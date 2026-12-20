import base64
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import requests
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

from main import app
from samarth import push, security
import push_reminders as worker


class PushTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        key = ec.generate_private_key(ec.SECP256R1())
        path = Path(temp.name)/"private.pem"
        path.write_bytes(key.private_bytes(serialization.Encoding.PEM,
            serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
        env = patch.dict(os.environ, VAPID_KEY_FILE=str(path), VAPID_CONTACT="mailto:test@example.org",
                         PUSH_DATABASE=temp.name+"/devices.sqlite3")
        env.start()
        self.addCleanup(env.stop)
        self.http = TestClient(app)
        self.addCleanup(self.http.close)
        self.owner = "one"
        self.sub = {"endpoint":"https://fcm.googleapis.com/fcm/send/example-only",
                    "keys":{"auth":base64.urlsafe_b64encode(os.urandom(16)).decode().rstrip("="),
                            "p256dh":push.public_key()}}

    def login(self):
        app.dependency_overrides[security.signed_in] = lambda:self.owner
        self.addCleanup(app.dependency_overrides.pop, security.signed_in)

    def post(self, action="enable"):
        return self.http.post("/push/"+action,json=self.sub)

    def test_auth_and_validation(self):
        self.assertEqual(self.post().status_code,401)
        self.login()
        self.assertEqual(self.http.get("/push/key").json()["key"],push.public_key())
        for url in ["https://example.org/fcm/send/x","https://fcm.googleapis.com@other.example/token",
                    "http://fcm.googleapis.com/abc123abc"]:
            self.sub["endpoint"]=url
            self.assertEqual(self.post().status_code,422)

    def test_owner(self):
        self.login()
        self.assertTrue(self.post().json()["enabled"])
        self.owner="two"
        self.assertFalse(self.post("disable").json()["enabled"])
        self.assertEqual(self.post().status_code,409)
        self.owner="one"
        self.assertTrue(self.post("status").json()["enabled"])
        self.assertFalse(self.post("disable").json()["enabled"])

    def test_encryption_and_daily_limit(self):
        self.login()
        self.post()
        result=requests.Response()
        result.status_code=201
        with patch.object(worker.settings,"supabase",object()), patch.object(worker,"due",return_value=True), patch.object(
                requests.Session,"send",return_value=result) as send:
            self.assertEqual(worker.run(False),0)
            send.assert_not_called()
            self.assertEqual(worker.run(True),0)
            self.assertEqual(worker.run(True),0)
            send.assert_called_once()
            request=send.call_args.args[0]
            self.assertEqual(request.headers["Content-Encoding"],"aes128gcm")
            self.assertFalse(send.call_args.kwargs["allow_redirects"])
            self.assertNotIn(b"example-only",request.body)

    def test_expired_endpoint(self):
        self.login()
        self.post()
        result=requests.Response()
        result.status_code=410
        with patch.object(worker.settings,"supabase",object()),patch.object(worker,"due",return_value=True),patch.object(
                requests.Session,"send",return_value=result):
            self.assertEqual(worker.run(True),1)
            self.assertFalse(self.post("status").json()["enabled"])
