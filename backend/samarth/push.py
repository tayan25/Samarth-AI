"""Device registrations for the single-host reminder worker."""
import base64
import os
import re
import sqlite3
from contextlib import contextmanager
from pathlib import Path

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import APIRouter, Depends, HTTPException, Request

from . import security

router = APIRouter(prefix="/push", dependencies=[Depends(security.limited)])
ENDPOINT = re.compile(
    r"https://(?:fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)/[a-zA-Z0-9_:.~%/?=&+-]{8,1900}"
)


def public_key():
    path = os.getenv("VAPID_KEY_FILE")
    if not path or not os.getenv("VAPID_CONTACT", "").startswith("mailto:"):
        return None
    key = serialization.load_pem_private_key(Path(path).read_bytes(), password=None)
    if not isinstance(key, ec.EllipticCurvePrivateKey) or not isinstance(key.curve, ec.SECP256R1):
        raise ValueError("Expected P-256")
    raw = key.public_key().public_bytes(serialization.Encoding.X962,
                                       serialization.PublicFormat.UncompressedPoint)
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


@contextmanager
def database():
    path = os.getenv("PUSH_DATABASE") or Path(__file__).resolve().parents[1] / "push.sqlite3"
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    try:
        with db:
            db.execute("""CREATE TABLE IF NOT EXISTS devices(
                endpoint TEXT PRIMARY KEY, owner TEXT NOT NULL, auth TEXT NOT NULL,
                p256dh TEXT NOT NULL, sent TEXT DEFAULT '')""")
            yield db
    finally:
        db.close()


@router.get("/key")
def key():
    return {"key": public_key()}


@router.post("/{action}")
async def device(action: str, request: Request, owner=Depends(security.signed_in)):
    if action not in ("enable", "disable", "status"):
        raise HTTPException(404)
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > 4096:
            raise HTTPException(413)
        body.extend(chunk)
    import json
    try:
        payload = json.loads(body)
        endpoint = payload["endpoint"]
        if not ENDPOINT.fullmatch(endpoint):
            raise ValueError
        if action == "enable":
            auth, point = payload["keys"]["auth"], payload["keys"]["p256dh"]
            if not re.fullmatch("[A-Za-z0-9_-]{22}", auth) or not re.fullmatch("[A-Za-z0-9_-]{87}", point):
                raise ValueError
            ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), base64.urlsafe_b64decode(point+"="))
    except (ValueError, KeyError, TypeError, RecursionError):
        raise HTTPException(422, "Invalid subscription") from None
    with database() as db:
        if action == "enable":
            if not public_key():
                raise HTTPException(503)
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT owner FROM devices WHERE endpoint=?", (endpoint,)).fetchone()
            if row and row["owner"] != owner:
                raise HTTPException(409)
            if not row and db.execute("SELECT count(*) FROM devices WHERE owner=?", (owner,)).fetchone()[0] >= 10:
                raise HTTPException(429)
            db.execute("""INSERT INTO devices(endpoint,owner,auth,p256dh) VALUES(?,?,?,?)
                       ON CONFLICT(endpoint) DO UPDATE SET auth=excluded.auth,p256dh=excluded.p256dh""",
                       (endpoint, owner, auth, point))
        elif action == "disable":
            db.execute("DELETE FROM devices WHERE endpoint=? AND owner=?", (endpoint, owner))
        enabled = db.execute("SELECT 1 FROM devices WHERE endpoint=? AND owner=?",
                             (endpoint, owner)).fetchone()
    return {"enabled": bool(enabled)}
