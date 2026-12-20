"""Offline contract tests. No network, real user session or database writes."""

import asyncio
import unittest
from contextlib import asynccontextmanager
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, MagicMock, patch

import httpx
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from main import app
from samarth import advisory, security, settings, voice
from samarth.eligibility import evaluate_scheme_rule


class FakeLive:
    def __init__(self):
        self.turns = asyncio.Queue()
        self.frames = []

    async def send_realtime_input(self, **event):
        self.frames.append(event)
        if "text" in event or "activity_end" in event:
            await self.turns.put(event.get("text", "বাংলা"))

    async def receive(self):
        text = await self.turns.get()
        if text == "reference test":
            yield NS(
                tool_call=NS(
                    function_calls=[
                        NS(
                            name="search_knowledge_base",
                            id="ref",
                            args={"query": "PM-KISAN status"},
                        )
                    ]
                ),
                server_content=None,
            )
        if text == "simulate disconnect":
            raise ConnectionError("private provider detail")
        yield NS(
            tool_call=None,
            server_content=NS(
                input_transcription=None,
                output_transcription=NS(text=text),
                model_turn=NS(parts=[NS(inline_data=NS(data=b"audio"))]),
                turn_complete=True,
            ),
        )


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.api = TestClient(app)
        self.origin = {"origin": "http://localhost:5500"}
        self.auth = {"type": "auth", "access_token": "test-token"}
        self.live = FakeLive()

        @asynccontextmanager
        async def connect(**kwargs):
            self.config = kwargs["config"]
            yield self.live

        fake = NS(aio=NS(live=NS(connect=connect)))
        self.enterContext(patch.object(settings, "ORIGINS", list(self.origin.values())))
        self.enterContext(patch.object(settings, "client", fake))
        self.enterContext(patch.object(security, "quota", security.Window()))

    def login(self):
        return self.enterContext(
            patch.object(security, "verify_user", AsyncMock(return_value="test-user"))
        )

    def test_public_health_and_coordinates(self):
        self.assertEqual(self.api.get("/health").json()["status"], "ok")
        for lat, lon in ((91, 0), (0, -181), ("nan", 0)):
            self.assertEqual(
                self.api.get(f"/weather?latitude={lat}&longitude={lon}").status_code,
                422,
            )

    def test_weather_handles_geocoder_outage(self):
        current = {
            "temperature_2m": 28.4,
            "relative_humidity_2m": 80,
            "wind_speed_10m": 6,
            "weather_code": 1,
        }
        response = MagicMock()
        response.json.return_value = {"current": current}
        with patch(
            "samarth.weather.httpx.AsyncClient.get",
            new=AsyncMock(side_effect=[response, httpx.ReadTimeout("private")]),
        ):
            result = self.api.get("/weather?latitude=22&longitude=88")
        self.assertEqual(result.json()["temperature"], 28)
        self.assertEqual(result.json()["location"], "Unknown")
        self.assertIsNone(result.json()["forecast"])

    def test_forecast_preserves_provider_time_and_skips_invalid_hours(self):
        from samarth.weather import rain_forecast

        data = {
            "current": {"time": 3600},
            "hourly": {
                "time": [3600, 7200, 10800, 14400, 18000, 40000],
                "precipitation_probability": [20, 65, None, 0, 101, 100],
            },
        }
        self.assertEqual(
            rain_forecast(data),
            {
                "time": 3600,
                "hours": [{"time": 7200, "chance": 65}, {"time": 14400, "chance": 0}],
            },
        )

    def test_weather_does_not_invent_data(self):
        response = MagicMock()
        response.json.return_value = {"current": {}}
        with patch(
            "samarth.weather.httpx.AsyncClient.get",
            new=AsyncMock(return_value=response),
        ):
            self.assertEqual(
                self.api.get("/weather?latitude=0&longitude=0").status_code, 502
            )

    def test_anonymous_and_admin_boundaries(self):
        for path in ("/ask?question=hello", "/knowledge/search?query=rice"):
            self.assertEqual(self.api.get(path).status_code, 401)
        with patch.object(settings, "ADMIN_TOKEN", ""):
            self.assertEqual(
                self.api.post("/knowledge/generate-embeddings").status_code, 503
            )
        with patch.object(settings, "ADMIN_TOKEN", "x" * 40):
            self.assertEqual(
                self.api.post("/knowledge/generate-embeddings").status_code, 403
            )

    def test_rejected_supabase_token(self):
        with (
            patch.object(settings, "SUPABASE_URL", "https://example.invalid"),
            patch.object(settings, "SERVICE_KEY", "test"),
            patch.object(
                httpx.AsyncClient,
                "get",
                new=AsyncMock(return_value=httpx.Response(401)),
            ),
        ):
            result = self.api.get(
                "/ask?question=hello", headers={"Authorization": "Bearer expired"}
            )
            self.assertEqual(result.status_code, 401)

    def test_search_limits_and_private_errors(self):
        self.login()
        with patch.object(advisory, "supabase") as db:
            db.table.side_effect = RuntimeError("private user information")
            self.assertEqual(
                self.api.get("/knowledge/search?query=...").status_code, 422
            )
            result = self.api.get("/knowledge/search?query=rice")
            self.assertEqual(result.status_code, 502)
            self.assertNotIn("private user information", result.text)
            for _ in range(18):
                self.api.get("/knowledge/search?query=...")
            self.assertEqual(
                self.api.get("/knowledge/search?query=rice").status_code, 429
            )

    def test_limits_expire(self):
        window = security.Window(capacity=2)
        with patch("samarth.security.time.monotonic", side_effect=[0, 1, 2, 61]):
            self.assertTrue(window.allow("a", 1))
            self.assertFalse(window.allow("a", 1))
            self.assertTrue(window.allow("b", 1))
            self.assertTrue(window.allow("a", 1))

    def test_no_origin_or_query_context(self):
        for path, headers in (
            ("/ws/voice", {}),
            ("/ws/voice?business_context=test", self.origin),
        ):
            with (
                self.assertRaises(WebSocketDisconnect),
                self.api.websocket_connect(path, headers=headers),
            ):
                self.fail("Connection should not open")

    def test_auth_required_before_input(self):
        with self.api.websocket_connect("/ws/voice", headers=self.origin) as ws:
            ws.send_json({"text": "hello"})
            self.assertEqual(ws.receive()["code"], 4401)
        self.assertFalse(self.live.frames)

    def test_context_and_audio_validation(self):
        self.login()
        for event in (dict(self.auth, context={"intent": "unknown"}), self.auth):
            with self.api.websocket_connect("/ws/voice", headers=self.origin) as ws:
                ws.send_json(event)
                if event == self.auth:
                    self.assertEqual(ws.receive_json()["type"], "connected")
                    ws.send_bytes(b"invalid")
                self.assertEqual(ws.receive()["code"], 1008)
        self.assertFalse(self.live.frames)

    def test_voice_evidence_comes_from_lookup(self):
        self.login()
        self.live.send_tool_response = AsyncMock()
        with patch("samarth.evidence.datetime") as clock:
            from datetime import date

            clock.now.return_value.date.return_value = date(2026, 12, 14)
            with self.api.websocket_connect("/ws/voice", headers=self.origin) as ws:
                ws.send_json(self.auth)
                self.assertEqual(ws.receive_json()["type"], "connected")
                ws.send_json({"text": "reference test"})
                self.assertEqual(ws.receive_json()["type"], "tool_call")
                event = ws.receive_json()
                self.assertEqual(event["type"], "evidence")
                self.assertEqual(event["sources"][0]["url"], "https://pmkisan.gov.in/")
                self.assertEqual(ws.receive_json()["type"], "assistant_transcript")
                self.assertEqual(ws.receive_bytes(), b"audio")
                self.assertEqual(ws.receive_json()["type"], "turn_complete")
                ws.send_bytes(b"invalid")
                self.assertEqual(ws.receive()["code"], 1008)

    def test_page_context_is_scoped(self):
        self.login()
        with self.api.websocket_connect("/ws/voice", headers=self.origin) as ws:
            page = {"page": "home-farming", "plant": "mint", "section": "farm-ledger",
                    "text": "not-shared", "url": "not-shared"}
            ws.send_json(dict(self.auth, page=page))
            self.assertEqual(ws.receive_json()["type"], "connected")
            prompt = self.config["system_instruction"]
            self.assertIn('"plant": "mint"', prompt)
            self.assertIn("Root a cutting", prompt)
            self.assertNotIn("not-shared", prompt)
            self.assertNotIn("farm-ledger", prompt)
            ws.send_bytes(b"invalid")
            self.assertEqual(ws.receive()["code"], 1008)

    def test_form_awareness(self):
        from samarth.page_context import page_context
        def field(page, key, **extra):
            return page_context(dict(page=page, field=dict(key=key, choice=2, value="secret",
                                     issue="valueMissing"), **extra)).get("active_field")
        self.assertIsNone(field("profile","location"))
        self.assertIsNone(field("loan-support","password"))
        self.assertIsNone(field("dashboard","monthly-income",section="farm-ledger"))
        income = field("loan-support","monthly-income")
        self.assertNotIn("secret", str(income))
        self.assertNotIn("selected", income)
        self.assertEqual(income["validation"],"required and empty")
        self.assertIn("one month",income["field"])
        self.assertIn("one year",field("government-schemes","annual-income")["field"])
        self.assertEqual(field("dashboard","interval",section="daily-plan")["selected"],"Every 3 days")
        self.assertEqual(field("start-business","type")["selected"],"Food business")

    def test_page_fields_are_allowlisted(self):
        from samarth.page_context import page_context
        for page in [None, [], {"page": "login"}, {"page": "admin"}, {"page": {}}]:
            self.assertEqual(page_context(page), {})
        weather = page_context(dict(page="dashboard", section="farm-weather",
                                    day="2026-12-18", lowC=10, highC=20, rainPercent=150,
                                    location="private"))
        self.assertEqual(weather["lowC"], 10)
        self.assertNotIn("rainPercent", weather)
        self.assertNotIn("location", weather)

    def test_personalized_farm_plan(self):
        from samarth.personal import farmer_snapshot, INDIA
        from datetime import datetime
        self.login()
        today = datetime.now(INDIA).date().isoformat()
        raw = dict(state="West Bengal", district="Nadia", occupation="Farmer",
                   phone="private", checks=[
                       dict(crop="mint", next_due=today, label="private"),
                       dict(crop="rice", next_due="2020-02-03"),
                       dict(crop="private", next_due="invalid"),
                       dict(crop="tomato", next_due="2099-01-01")])
        snapshot = farmer_snapshot(raw)
        self.assertEqual([c["status"] for c in snapshot["checks"]], ["overdue", "today", "upcoming"])
        self.assertTrue(snapshot["partial"])
        self.assertEqual(farmer_snapshot({"phone":"secret", "occupation":"x"*81}), {})
        self.assertEqual(len(farmer_snapshot({"checks":raw["checks"][:1]*30})["checks"]), 8)
        with self.api.websocket_connect("/ws/voice", headers=self.origin) as ws:
            ws.send_json(dict(self.auth, personal=raw))
            self.assertEqual(ws.receive_json()["type"], "connected")
            prompt = self.config["system_instruction"]
            self.assertIn('"district": "Nadia"', prompt)
            self.assertIn('"status": "overdue"', prompt)
            self.assertNotIn('"private"', prompt)
            ws.send_bytes(b"invalid")
            self.assertEqual(ws.receive()["code"], 1008)

    def test_farm_context_is_limited(self):
        self.login()
        with self.api.websocket_connect("/ws/voice", headers=self.origin) as ws:
            farm = {"crops": "Rice", "area": "x" * 61, "email": "not-shared"}
            ws.send_json(dict(self.auth, farm=farm))
            self.assertEqual(ws.receive_json()["type"], "connected")
            prompt = self.config["system_instruction"]
            self.assertIn('"farm_crops": "Rice"', prompt)
            self.assertNotIn("farm_area", prompt)
            self.assertNotIn("not-shared", prompt)
            ws.send_bytes(b"invalid")
            self.assertEqual(ws.receive()["code"], 1008)

    def test_selected_exchange_is_scoped_and_bounded(self):
        self.login()
        key = "20000000-0000-0000-0000-000000000001"
        query = MagicMock()
        query.select.return_value = query.eq.return_value = query.limit.return_value = (
            query
        )
        query.execute.return_value.data = [
            {"question": "My tomato pot", "answer": "a" * 3000}
        ]
        db = MagicMock()
        db.table.return_value = query
        with patch.object(settings, "supabase", db):
            with self.api.websocket_connect("/ws/voice", headers=self.origin) as ws:
                ws.send_json(
                    dict(self.auth, exchange_id=key, facts=["Balcony", "Z" * 161])
                )
                self.assertEqual(ws.receive_json()["type"], "connected")
                query.eq.assert_any_call("user_id", "test-user")
                query.eq.assert_any_call("id", key)
                prompt = self.config["system_instruction"]
                self.assertIn("My tomato pot", prompt)
                self.assertIn("Balcony", prompt)
                self.assertNotIn("Z" * 161, prompt)
                self.assertNotIn("a" * 2001, prompt)
                ws.send_bytes(b"invalid")
                self.assertEqual(ws.receive()["code"], 1008)
            query.execute.return_value.data = []
            with self.api.websocket_connect("/ws/voice", headers=self.origin) as ws:
                ws.send_json(dict(self.auth, exchange_id=key))
                self.assertEqual(ws.receive()["code"], 1008)
            # Each connection runs on a new TestClient loop and needs its own queue.
            self.live = FakeLive()
            with self.api.websocket_connect("/ws/voice", headers=self.origin) as ws:
                ws.send_json(self.auth)
                self.assertEqual(ws.receive_json()["type"], "connected")
                self.assertNotIn("My tomato pot", self.config["system_instruction"])
                self.assertNotIn("Balcony", self.config["system_instruction"])
                ws.send_bytes(b"invalid")
                self.assertEqual(ws.receive()["code"], 1008)

    def test_multiple_turns_and_upstream_disconnect(self):
        check = self.login()
        with self.api.websocket_connect("/ws/voice", headers=self.origin) as ws:
            ws.send_json(
                dict(self.auth, context={"intent": "loan_support", "location": "কলকাতা"})
            )
            self.assertEqual(ws.receive_json()["type"], "connected")
            check.assert_awaited_once_with("test-token")
            self.assertIn("কলকাতা", self.config["system_instruction"])
            for text in ("नमस्ते", "বাংলা"):
                if text == "বাংলা":
                    ws.send_json({"activity_start": True})
                    ws.send_bytes(bytes(1024))
                    ws.send_json({"audio_end": True})
                else:
                    ws.send_json({"text": text})
                self.assertEqual(ws.receive_json()["text"], text)
                self.assertEqual(ws.receive_bytes(), b"audio")
                self.assertEqual(ws.receive_json()["type"], "turn_complete")
            ws.send_json({"text": "simulate disconnect"})
            self.assertEqual(ws.receive()["code"], 1011)
        self.assertFalse(voice.active)

    def test_rule_missing_values_stay_unknown(self):
        rule = {"field_name": "project_cost_vs_turnover", "operator": "<="}
        self.assertEqual(evaluate_scheme_rule(rule, {}), "UNKNOWN")
        self.assertEqual(
            evaluate_scheme_rule(rule, {"project_cost": 5, "annual_turnover": 7}),
            "PASS",
        )
        self.assertEqual(
            evaluate_scheme_rule(rule, {"project_cost": 8, "annual_turnover": 7}),
            "FAIL",
        )
