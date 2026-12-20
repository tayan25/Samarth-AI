"""Atomic sliding limits and finite voice leases on one host's local disk."""

import hashlib
import json
import os
import secrets
import sqlite3
import time
from contextlib import closing, contextmanager
from pathlib import Path

from fastapi import HTTPException


class SharedWindow:
    def __init__(self, path):
        self.path = Path(path)
        if not self.path.is_absolute():
            raise ValueError("SAMARTH_LIMIT_DB must be an absolute local path")
        with self.transaction() as db:
            db.execute("create table if not exists salt (id integer primary key, value blob)")
            db.execute("insert or ignore into salt values (1, ?)", (secrets.token_bytes(32),))
            self.salt = db.execute("select value from salt where id=1").fetchone()[0]
            db.execute("create table if not exists hits (bucket text, expires real)")
            db.execute("create index if not exists expiry on hits(expires)")
            db.execute("create index if not exists buckets on hits(bucket)")
            db.execute("create table if not exists leases (id text primary key, owner text, expires real)")

    @contextmanager
    def transaction(self):
        try:
            with closing(sqlite3.connect(self.path, timeout=2)) as db, db:
                db.execute("begin immediate")
                yield db
        except sqlite3.Error:
            # Never silently bypass a shared limit on storage contention/failure.
            raise HTTPException(503, "Limits temporarily unavailable") from None

    def digest(self, key):
        return hashlib.blake2b(json.dumps(key).encode(), key=self.salt, digest_size=20).hexdigest()

    def allow(self, key, limit):
        bucket = self.digest(key)
        with self.transaction() as db:
            now = time.time()
            db.execute("delete from hits where expires <= ?", (now,))
            count = db.execute("select count(*) from hits where bucket=?", (bucket,)).fetchone()[0]
            if count >= limit:
                return False
            db.execute("insert into hits values (?,?)", (bucket, now + 60))
            return True

    def acquire(self, user):
        owner = self.digest(user)
        token = secrets.token_hex(16)
        with self.transaction() as db:
            now = time.time()
            db.execute("delete from leases where expires <= ?", (now,))
            total, own = db.execute("select count(*), count(*) filter(where owner=?) from leases",
                                    (owner,)).fetchone()
            if total >= 64 or own >= 2:
                raise HTTPException(429, "Too many voice sessions")
            # The voice bridge is bounded to 900s plus connection setup.
            db.execute("insert into leases values (?,?,?)", (token, owner, now + 960))
        return token

    def release(self, token):
        with self.transaction() as db:
            db.execute("delete from leases where id=?", (token,))


def configured_window(local):
    path = os.getenv("SAMARTH_LIMIT_DB")
    if path:
        return SharedWindow(path)
    if int(os.getenv("WEB_CONCURRENCY") or "1") > 1:
        raise RuntimeError("Set SAMARTH_LIMIT_DB before starting multiple workers")
    return local
