"""Local-only ASGI load rehearsal. No provider calls or live user traffic."""
import asyncio
import os
from pathlib import Path
import sys
import time

for key in ("GEMINI_API_KEY", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SAMARTH_LIMIT_DB"):
    os.environ[key] = ""
os.environ["WEB_CONCURRENCY"] = "1"
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
import httpx
from main import app


async def run():
    times = []
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),
                                 base_url="http://localhost") as client:
        async def worker():
            for i in range(25):
                start = time.perf_counter()
                path, expected = ("/health", 200) if i % 2 == 0 else ("/ask", 401)
                response = await client.get(path)
                if path == "/ask" and response.status_code == 429:
                    expected = 429
                    throttled.append(i)
                if response.status_code != expected:
                    raise RuntimeError(f"{path} returned {response.status_code}")
                times.append(1000 * (time.perf_counter() - start))

        throttled = []
        await asyncio.gather(*(worker() for _ in range(20)))
        if len(throttled) != 150:
            raise RuntimeError("Expected 90 unauthenticated requests before throttling")
    print(f"{len(times)} local responses, 20 clients, p95 {sorted(times)[474]:.1f} ms")


if __name__ == "__main__":
    asyncio.run(run())
