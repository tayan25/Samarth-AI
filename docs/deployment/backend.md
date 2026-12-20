# Backend deployment

Set FRONTEND_ORIGINS to the exact trusted browser origins separated by commas. Configure HTTPS and WSS, forward WebSocket upgrades to /ws/voice and allow 64 KiB frames. Deploy the frontend and backend together for the authenticated voice handshake.

Disable query-string and authorization logging throughout the proxy and application stack. Use Uvicorn with --no-access-log --ws-max-size 65536 --ws-max-queue 16. Trust forwarded addresses only from your proxy.

Single-process development uses in-memory limits. For multiple workers on one host, set `SAMARTH_LIMIT_DB` to the same absolute SQLite filename on a private local disk for every worker. Provision its directory first. Set `WEB_CONCURRENCY` explicitly to enable the startup check. An explicit Uvicorn worker count alone is not detected. For example, from the backend directory on Windows:

```powershell
$env:SAMARTH_LIMIT_DB = Join-Path $env:LOCALAPPDATA "samarth-limits.sqlite3"
$env:WEB_CONCURRENCY = "2"
.\.venv\Scripts\python.exe -m uvicorn main:app --no-access-log --ws-max-size 65536 --ws-max-queue 16
```

The shared database serializes admission checks, uses hashed bucket keys and expires request hits after 60 seconds. Voice session leases expire after 960 seconds if a worker crashes. Storage errors fail closed. Photo processing concurrency remains local to each worker. Load-test before expanding. Never share the SQLite file over the network. Multiple hosts require a central gateway or distributed limiter. Keep service and maintenance credentials on the server. Review the [database rollout](../../supabase/README.md) and [pilot plan](pilot.md) before production.
