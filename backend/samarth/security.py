"""Single-process quotas and server-side Supabase session checks."""

import asyncio
import secrets
import time
from collections import OrderedDict, deque
from threading import Lock
from typing import Annotated

import httpx
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from . import settings
from .shared_limits import configured_window


class Window:
    def __init__(self, seconds=60, capacity=10000):
        self.seconds = seconds
        self.capacity = capacity
        self.buckets = OrderedDict()
        self.lock = Lock()

    def allow(self, key, limit):
        with self.lock:
            now = time.monotonic()
            cutoff = now - self.seconds
            while self.buckets and next(iter(self.buckets.values()))[-1] <= cutoff:
                self.buckets.popitem(last=False)
            if key not in self.buckets and len(self.buckets) >= self.capacity:
                return False
            hits = self.buckets.setdefault(key, deque())
            while hits and hits[0] <= cutoff:
                hits.popleft()
            if len(hits) >= limit:
                return False
            hits.append(now)
            self.buckets.move_to_end(key)
            return True


quota = configured_window(Window())


async def allow(key, limit):
    if isinstance(quota, Window):
        return quota.allow(key, limit)
    return await asyncio.to_thread(quota.allow, key, limit)


bearer = HTTPBearer(auto_error=False)


def peer(connection):
    return connection.client.host if connection.client else "unknown"


def limited(request: Request):
    if not quota.allow(("http", peer(request)), 90):
        raise HTTPException(429, "Too many requests", headers={"Retry-After": "60"})


async def verify_user(token):
    if (
        not isinstance(token, str)
        or not token.isascii()
        or not token.isprintable()
        or not 1 <= len(token) <= 8192
    ):
        raise HTTPException(401, "Sign in required")
    if not settings.SUPABASE_URL or not settings.SERVICE_KEY:
        raise HTTPException(503, "Authentication unavailable")
    try:
        async with httpx.AsyncClient(timeout=6) as http:
            response = await http.get(
                settings.SUPABASE_URL + "/auth/v1/user",
                headers={
                    "apikey": settings.SERVICE_KEY,
                    "Authorization": "Bearer " + token,
                },
            )
            if response.status_code in (400, 401, 403):
                raise HTTPException(401, "Invalid session")
            response.raise_for_status()
            user = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(503, "Authentication unavailable") from exc
    if not isinstance(user, dict) or not user.get("id") or user.get("is_anonymous"):
        raise HTTPException(401, "Sign in required")
    return user["id"]


async def signed_in(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
):
    user = await verify_user(credentials.credentials if credentials else None)
    if not await allow(("knowledge", user), 20):
        raise HTTPException(429, "Too many requests", headers={"Retry-After": "60"})
    return user


def maintenance(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
):
    secret = settings.ADMIN_TOKEN
    if len(secret) < 32:
        raise HTTPException(503, "Maintenance disabled")
    if not credentials or not secrets.compare_digest(
        credentials.credentials.encode(), secret.encode()
    ):
        raise HTTPException(403, "Admin access required")
    if not quota.allow("embeddings", 1):
        raise HTTPException(429, "Maintenance request already submitted")
