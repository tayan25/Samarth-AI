# Python API

Run `main:app` from `backend/`. The entry point registers routers from samarth. Settings and security are shared across voice, advisory, knowledge and weather modules. The browser uses `frontend/src/lib/api.js` for HTTP and derives the WebSocket URL from the same base.

| Method | Route | Details |
| --- | --- | --- |
| GET | /health | Local startup check |
| GET | /weather | [Location and weather](../api/weather.md) |
| WS | /ws/voice | [Audio streaming](../api/voice.md) and [chat](../api/chat.md) |
| GET | /ask | Supabase Bearer token required |
| GET | /knowledge/search | [Knowledge lookup](../api/knowledge.md) |
| POST | /knowledge/generate-embeddings | Disabled by default, requires admin token |

A passing health request checks application startup. It does not validate live provider credentials, model availability or row-level security.
