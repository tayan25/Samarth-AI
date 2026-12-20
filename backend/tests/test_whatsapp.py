import asyncio
import hashlib
import hmac
import io
import json
import os
import tempfile
import time
import unittest
import httpx
from datetime import datetime
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
from PIL import Image

import whatsapp_alerts as alerts
from main import app
from samarth import whatsapp as wa, security

URL = "/whatsapp/webhook"
PHONE = "910000000000"


class TransportTests(unittest.IsolatedAsyncioTestCase):
    async def test_download_and_reply(self):
        host = "lookaside.fbsbx.com"
        calls = []

        def handle(request):
            calls.append(request)
            if request.method == "POST":
                return httpx.Response(200, json={"messages": [{"id": "ok"}]})
            if request.url.host == "graph.facebook.com":
                return httpx.Response(200, json={"url": "https://" + host + "/file"})
            return httpx.Response(200, content=b"voice", headers={"content-type":"audio/ogg; codecs=opus"})

        def fake():
            return httpx.AsyncClient(transport=httpx.MockTransport(handle))

        with patch.dict(os.environ, WA_PHONE_ID="123", WA_GRAPH_VERSION="v23.0"), patch.object(
                wa.cloud, "client", fake):
            self.assertEqual(await wa.cloud.media("42", "audio"), (b"voice", "audio/ogg"))
            host = "lookaside.fbsbx.com.example.org"
            with self.assertRaises(ValueError):
                await wa.cloud.media("42", "audio")
            self.assertEqual(len(calls), 3)
            await wa.cloud.send(PHONE, {"type":"text","text":{"body":"test"}})
            self.assertEqual(calls[-1].url.path, "/v23.0/123/messages")
            self.assertEqual(json.loads(calls[-1].content)["to"], PHONE)


class WhatsAppTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.http = TestClient(app)
        self.addCleanup(self.http.close)
        self.send = AsyncMock()
        self.ai = AsyncMock(return_value=SimpleNamespace(text="বাংলা উত্তর"))
        mock = SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(generate_content=self.ai)))
        self.media = AsyncMock(return_value=(b"example", "audio/ogg"))
        for p in [patch.dict(os.environ, WA_DATABASE=tmp.name+"/wa.sqlite3",
                             WA_PHONE_ID="123", WA_APP_SECRET="fixture", WA_ACCESS_TOKEN="fixture",
                             WA_VERIFY_TOKEN="verify", WA_GRAPH_VERSION="v23.0",
                             WA_SCHEMES_TEMPLATE="update", WA_WEATHER_TEMPLATE="rain",
                             WA_SCHEMES_DATE=datetime.now(alerts.IST).date().isoformat()),
                  patch.object(wa.cloud, "send", self.send),
                  patch.object(wa.cloud, "media", self.media),
                  patch.object(wa.settings, "client", mock),
                  patch.object(security, "quota", security.Window())]:
            p.start()
            self.addCleanup(p.stop)
        self.addCleanup(wa.history.clear)

    def post(self, body="", kind="text", ident=None, number="123", bad=False):
        msg = {"id": ident or str(time.time_ns()), "timestamp": str(int(time.time())),
               "from": PHONE, "type": kind, kind: {"body": body} if kind == "text" else body}
        value = {"metadata": {"phone_number_id": number}, "messages": [msg]}
        data = json.dumps({"object": "whatsapp_business_account", "entry": [
            {"changes": [{"field": "messages", "value": value}]}]}).encode()
        sig = hmac.new(b"fixture", data, hashlib.sha256).hexdigest()
        return self.http.post(URL, content=data, headers={
            "X-Hub-Signature-256": "sha256=" + ("bad" if bad else sig)})

    def test_verification(self):
        self.assertEqual(self.http.get(URL).status_code, 403)
        self.assertEqual(self.http.get(URL+"?hub.mode=subscribe&hub.verify_token=verify&hub.challenge=abc").text, "abc")
        self.assertEqual(self.post("START", bad=True).status_code, 403)
        self.post("START", number="321")
        self.send.assert_not_called()
        with patch.dict(os.environ, WA_APP_SECRET=""):
            self.assertEqual(self.post().status_code, 503)

    def test_consent_media_and_stop(self):
        self.post({"id": "12"}, "audio")
        self.media.assert_not_called()
        self.post("START bn")
        self.post("প্রশ্ন", ident="repeat")
        self.post("প্রশ্ন", ident="repeat")
        self.assertEqual(self.ai.await_count, 1)
        self.assertIn('"bn"', self.ai.call_args.kwargs["contents"][0])
        self.post({"id": "12"}, "audio")
        self.media.assert_awaited_with("12", "audio")
        self.media.return_value = b"fake", "image/jpeg"
        self.post({"id": "13", "caption": "spots"}, "image")
        self.media.assert_awaited_with("13", "image")
        self.assertEqual(self.ai.await_count, 3)
        self.assertNotIn(PHONE, self.ai.call_args.kwargs["contents"][0])
        self.post("STOP")
        self.assertIsNone(wa.store.contact(PHONE))
        self.assertNotIn(PHONE, wa.history)

    def test_alerts(self):
        self.post("START")
        pin = {"latitude": 22.573, "longitude": 88.363}
        self.post(pin, "location")
        self.assertEqual(wa.store.contacts(), [])
        self.post("WEATHER")
        self.post(pin, "location")
        self.post("SCHEMES")
        self.send.reset_mock()
        with patch.object(alerts,"forecast", AsyncMock(return_value=["90","28"])) as forecast:
            asyncio.run(alerts.run("weather"))
            self.send.assert_not_called()
            for topic in ["weather","schemes","schemes","weather"]:
                self.assertEqual(asyncio.run(alerts.run(topic, True)), 0)
            forecast.assert_awaited_with(22.57,88.36)
            self.assertEqual(self.send.await_count, 2)
            self.post("STOP")
            self.assertFalse(wa.store.contacts())

    def test_stale_weather(self):
        now = time.time()
        data = {"time":now-4000, "hours":[{"time":now+1200,"temp":31,"chance":90}]}
        with patch.object(alerts.weather, "get_weather", AsyncMock(return_value={"outlook":data})):
            self.assertIsNone(asyncio.run(alerts.forecast(1,2)))
            data["time"] = now
            self.assertEqual(asyncio.run(alerts.forecast(1,2)), ["90","31"])

    def test_strip_metadata(self):
        raw = io.BytesIO()
        exif = Image.Exif()
        exif[270] = "secret-location"
        Image.new("RGB", (1600, 800)).save(raw, "JPEG", exif=exif)
        clean = wa.cloud.photo(raw.getvalue())
        self.assertNotIn(b"secret-location", clean)
        self.assertEqual(Image.open(io.BytesIO(clean)).width, 1280)
