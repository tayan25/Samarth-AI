"""Single-host WhatsApp consent, replay protection and delivery receipts."""
import hashlib
import os
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path


@contextmanager
def database():
    path = os.getenv("WA_DATABASE") or Path(__file__).resolve().parents[1] / "whatsapp.sqlite3"
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    try:
        with db:
            db.execute("""CREATE TABLE IF NOT EXISTS contacts(
                phone TEXT PRIMARY KEY, joined INTEGER, lang TEXT, schemes INTEGER,
                weather INTEGER, lat REAL, lon REAL)""")
            db.execute("CREATE TABLE IF NOT EXISTS receipts(id TEXT PRIMARY KEY, stamp INTEGER)")
            yield db
    finally:
        db.close()


def digest(key):
    return hashlib.sha256(key.encode()).hexdigest()


def claim(key):
    now = int(time.time())
    with database() as db:
        db.execute("DELETE FROM receipts WHERE stamp < ?", (now - 8 * 86400,))
        return db.execute("INSERT OR IGNORE INTO receipts VALUES (?,?)",
                          (digest(key), now)).rowcount == 1


def release(key):
    with database() as db:
        db.execute("DELETE FROM receipts WHERE id=?", (digest(key),))


def contacts():
    with database() as db:
        return db.execute("SELECT * FROM contacts WHERE schemes OR lat IS NOT NULL").fetchall()


def contact(phone, action="", value=None):
    now = int(time.time())
    with database() as db:
        if action == "STOP":
            db.execute("DELETE FROM contacts WHERE phone=?", (phone,))
        elif action == "START":
            db.execute("INSERT OR IGNORE INTO contacts VALUES(?,?,?,0,0,NULL,NULL)",
                       (phone, now, value or "en"))
        elif action == "LANG":
            db.execute("UPDATE contacts SET lang=? WHERE phone=?", (value, phone))
        elif action == "SCHEMES":
            db.execute("UPDATE contacts SET schemes=? WHERE phone=?", (now, phone))
        elif action == "WEATHER":
            db.execute("UPDATE contacts SET weather=? WHERE phone=?", (now, phone))
        elif action == "PIN":
            db.execute("""UPDATE contacts SET lat=?,lon=?,weather=0
                          WHERE phone=? AND weather>?""", (*value, phone, now-600))
        return db.execute("SELECT * FROM contacts WHERE phone=?", (phone,)).fetchone()
