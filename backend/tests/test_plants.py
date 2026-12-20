import base64
import io
import json
import unittest
from unittest.mock import AsyncMock, patch
from types import SimpleNamespace

from fastapi.testclient import TestClient
from PIL import Image, ImageFilter

from main import app
from samarth import security, settings


def sample(flat=False, size=320, blurred=False):
    image = Image.new("RGB", (size, 240), "green")
    if not flat:
        for x in range(0, size, 20):
            image.paste("yellow", (x, 0, x+5, 240))
    if blurred:
        image = image.filter(ImageFilter.GaussianBlur(28))
    data = io.BytesIO()
    exif = Image.Exif()
    exif[270] = "private-GPS-fixture"
    image.save(data, "JPEG", exif=exif)
    return base64.b64encode(data.getvalue()).decode()


class PlantCheckTests(unittest.TestCase):
    def setUp(self):
        self.http = TestClient(app)
        self.addCleanup(self.http.close)
        self.payload = dict(crop="mint", symptoms="spots", since="today",
                            consent=True, jpeg=sample())
        self.generate = AsyncMock()
        mock = SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(
            generate_content=self.generate)))
        for p in [patch.object(settings, "client", mock),
                  patch.object(settings, "supabase", None),
                  patch.object(security, "quota", security.Window())]:
            p.start()
            self.addCleanup(p.stop)
        app.dependency_overrides[security.signed_in] = lambda: "fixture"
        self.addCleanup(app.dependency_overrides.pop, security.signed_in, None)

    def post(self, **changes):
        return self.http.post("/plants/check", json={**self.payload, **changes})

    def test_chat_attachment(self):
        self.generate.return_value = SimpleNamespace(text="Summary")
        payload = dict(question="Explain", consent=True, locale="bn",
                       mime="image/jpeg", data=sample())
        path = "/chat/analyze"
        with patch.dict(app.dependency_overrides, {}, clear=True):
            self.assertEqual(self.http.post(path, json=payload).status_code, 401)
        for invalid in [dict(consent=False), dict(mime="application/pdf"),
                        dict(data="AAAA"), dict(locale="unknown")]:
            self.assertEqual(self.http.post(path, json={**payload, **invalid}).status_code, 422)
        self.assertEqual(self.http.post(path, json={**payload,"data":"x"*5700000}).status_code,413)
        self.generate.assert_not_awaited()
        result = self.http.post(path, json=payload)
        self.assertEqual(result.json(), {"answer":"Summary"})
        self.assertEqual(result.headers["cache-control"], "no-store")
        args = self.generate.call_args.kwargs
        self.assertNotIn(b"private-GPS-fixture", args["contents"][0].inline_data.data)
        self.assertIn("Bengali", args["config"].system_instruction)
        self.assertEqual(self.http.post(path, json=payload).status_code, 429)
        self.generate.assert_awaited_once()

    def test_chat_pdf(self):
        self.generate.return_value = SimpleNamespace(text="Summary")
        pdf = io.BytesIO()
        Image.new("RGB", (200,200)).save(pdf, "PDF")
        payload = dict(mime="application/pdf", question="", consent=True, locale="hi",
                       data=base64.b64encode(pdf.getvalue()).decode(),
                       personal={"occupation":"Farmer","email":"private@example.com"})
        self.assertEqual(self.http.post("/chat/analyze", json=payload).status_code, 200)
        self.assertEqual(self.generate.call_args.kwargs["contents"][0].inline_data.data, pdf.getvalue())
        prompt = self.generate.call_args.kwargs["config"].system_instruction
        self.assertIn('"occupation": "Farmer"', prompt)
        self.assertNotIn("private@example.com", prompt)

    def test_auth_required(self):
        with patch.dict(app.dependency_overrides, {}, clear=True):
            self.assertEqual(self.post().status_code, 401)
        self.generate.assert_not_awaited()

    def test_reject_without_echoing(self):
        for changes in [dict(consent=False), dict(consent=1), dict(since="  "),
                        dict(jpeg="not-a-photo"), dict(symptoms=" "*4)]:
            r = self.post(**changes)
            self.assertEqual(r.status_code, 422)
            self.assertNotIn("mint", r.text)
        self.assertEqual(self.post(jpeg="a"*2_100_000).status_code, 413)
        self.generate.assert_not_awaited()

    def test_total_limit(self):
        self.assertEqual(self.post(jpeg="a"*6_100_000).status_code, 413)
        self.generate.assert_not_awaited()

    def test_multiple_angles(self):
        self.assertEqual(self.post(views=[sample()]).status_code, 422)
        self.assertEqual(self.post(views=[sample(size=n) for n in (360,400,440)]).status_code,422)
        self.assertEqual(self.post(views=[sample(True)]).json(), {"result":"unclear"})
        self.generate.assert_not_awaited()
        self.generate.return_value = SimpleNamespace(text='{"result":"spots"}')
        self.assertEqual(self.post(views=[sample(size=360),sample(size=400)]).json(), {"result":"spots"})
        parts = self.generate.await_args.kwargs["contents"][2:]
        self.assertEqual(len(parts),3)
        for part in parts:
            self.assertNotIn(b"private-GPS-fixture",part.inline_data.data)

    def test_quality_and_size(self):
        self.assertEqual(self.post(jpeg=sample(True)).json(), {"result":"unclear"})
        self.assertEqual(self.post(jpeg=sample(blurred=True)).json(), {"result":"unclear"})
        self.assertEqual(self.post(jpeg=sample(size=1300)).status_code, 413)
        self.generate.assert_not_awaited()

    def test_output_and_privacy(self):
        for result in ("unclear","uncertain","healthy","pests","water","spots"):
            self.generate.return_value = SimpleNamespace(text=json.dumps({"result":result}))
            r = self.post()
            self.assertEqual(r.status_code, 200, r.text)
            self.assertEqual(r.json(), {"result": result})
            self.assertEqual(r.headers["cache-control"], "no-store")
        args = self.generate.await_args.kwargs["contents"]
        self.assertEqual(json.loads(args[1]), {"crop":"mint","symptoms":"spots","since":"today"})
        self.assertNotIn(b"private-GPS-fixture", args[2].inline_data.data)
        self.assertEqual(self.post().status_code, 429)

    def test_arbitrary_model_output_rejected(self):
        self.generate.return_value = SimpleNamespace(text='{"result":"unsupported"}')
        self.assertEqual(self.post().status_code, 502)
        self.generate.side_effect = RuntimeError("private")
        self.assertNotIn("private", self.post().text)
