"""Best-effort aggregate counters. Never collect request content or user IDs."""
import asyncio
import logging
from contextvars import ContextVar

from . import settings

FEATURES = {
    "/chat/analyze": "Advice",
    "/ask": "Advice", "/plants/check": "Plant doctor",
    "/crops/recommend": "Crops", "/ledger/draft": "Ledger",
    "/weather": "Weather", "/mandi": "Markets",
    "/knowledge/search": "Search", "/ws/voice": "Voice",
}
_current = ContextVar("metrics", default=None)
_pending = set()


def model_attempt():
    state = _current.get()
    if state is not None:
        state["used_ai"] = True


async def _save(state):
    try:
        await asyncio.to_thread(settings.supabase.rpc("team_record", state).execute)
    except Exception:
        logging.getLogger(__name__).warning("Usage counter unavailable")


class Usage:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        feature = FEATURES.get(scope.get("path"))
        if not feature or not settings.supabase or scope.get("method") == "OPTIONS":
            return await self.app(scope, receive, send)
        state = dict(feature_name=feature, used_ai=False, failed=False)
        token = _current.set(state)

        async def observe(event):
            if event["type"] == "http.response.start":
                state["failed"] = event["status"] >= 400
            if event["type"] == "websocket.close":
                state["failed"] = event.get("code", 1000) not in (1000, 1001)
            await send(event)

        try:
            await self.app(scope, receive, observe)
        except Exception:
            state["failed"] = True
            raise
        finally:
            _current.reset(token)
            if len(_pending) < 32:
                task = asyncio.create_task(_save(state))
                _pending.add(task)
                task.add_done_callback(_pending.discard)
