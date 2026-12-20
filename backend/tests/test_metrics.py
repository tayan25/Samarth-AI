import asyncio
import unittest
from unittest.mock import AsyncMock, patch
from samarth import metrics


class Counters(unittest.IsolatedAsyncioTestCase):
    async def test_concurrent_and_private(self):
        async def endpoint(scope, receive, send):
            if scope["path"] == "/ask":
                await asyncio.to_thread(metrics.model_attempt)
                await send({"type":"http.response.start","status":502})
            elif scope["path"] == "/ws/voice":
                metrics.model_attempt()
                await send({"type":"websocket.close","code":1000})
            else:
                await send({"type":"http.response.start","status":200})

        app = metrics.Usage(endpoint)
        with patch.object(metrics.settings, "supabase", True), patch.object(metrics, "_save", new_callable=AsyncMock) as save:
            await asyncio.gather(*(app({"path":path,"query_string":b"secret"}, None, AsyncMock())
                                   for path in ["/ask","/weather","/ws/voice","/health"]))
            await asyncio.sleep(0)
            self.assertCountEqual([c.args[0] for c in save.await_args_list], [
                dict(feature_name="Voice", used_ai=True, failed=False),
                dict(feature_name="Advice", used_ai=True, failed=True),
                dict(feature_name="Weather", used_ai=False, failed=False),
            ])
