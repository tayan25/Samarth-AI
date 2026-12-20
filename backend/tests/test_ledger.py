import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient

from main import app
from samarth import security, settings


class ExpenseTests(unittest.TestCase):
    def test_draft(self):
        generate = AsyncMock(return_value=SimpleNamespace(
            text='{"crop":"Rice","rupees":"450.75","note":"Seed"}'))
        client = SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(generate_content=generate)))
        with TestClient(app) as http, patch.object(settings, "client", client), patch.object(
                security, "quota", security.Window()):
            def send(size):
                return http.post("/ledger/draft", headers={"content-type":"application/octet-stream"},
                                 content=bytes(size))
            self.assertIn(send(8000).status_code, (401,403))
            app.dependency_overrides[security.signed_in] = lambda: "fixture"
            self.addCleanup(app.dependency_overrides.pop, security.signed_in)
            self.assertEqual(send(640002).status_code, 413)
            self.assertEqual(send(10).status_code, 422)
            generate.assert_not_called()
            response = send(16000)
            self.assertEqual(response.json()["rupees"], "450.75")
            self.assertEqual(response.headers["cache-control"], "no-store")
            self.assertTrue(generate.call_args.kwargs["contents"][1].inline_data.data.startswith(b"RIFF"))
            generate.return_value.text='{"crop":"","rupees":"","note":""}'
            self.assertEqual(send(16000).status_code,422)
            generate.return_value.text='{"crop":"Rice","rupees":"-10","note":""}'
            self.assertEqual(send(16000).status_code,502)
