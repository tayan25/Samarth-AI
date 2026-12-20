# Environment settings

For a fresh checkout with authorized access to the shared project, obtain
`samarth-env.key` privately from the owner. Save it outside the repository
in your Downloads folder. From the project root, run this with Node.js.

```powershell
node docs/setup/unlock-env.mjs
```

Alternatively, pass the full path to the key as the first argument. The script
verifies both encrypted files before writing and refuses to overwrite existing
settings. Keep the key and decrypted files private. Continue with the
[installation steps](installation.md). To use your own credentials instead,
copy each app's `.env.example` to `.env` and fill in the settings below.

Each application has a local `.env` and a safe `.env.example`. Only copy an example when creating a new environment. Rebuilding Vite is necessary after changing production settings.

| Setting | Location | Usage |
| --- | --- | --- |
| VITE_API_URL | frontend | HTTP base URL, normally http://127.0.0.1:8000 |
| VITE_SUPABASE_URL | frontend | Supabase project URL |
| VITE_SUPABASE_PUBLISHABLE_KEY | frontend | Public browser credential |
| SUPABASE_URL | backend | Same project as the frontend |
| SUPABASE_SERVICE_ROLE_KEY | backend | Server-only database access |
| GEMINI_API_KEY | backend | Server-only AI access |
| FRONTEND_ORIGINS | backend | Comma-separated trusted HTTP and WebSocket browser origins. Defaults to localhost and 127.0.0.1 on port 5500. |
| EMBEDDING_ADMIN_TOKEN | backend | Optional independent random maintenance token, at least 32 characters. Keep blank to disable embedding updates. |
| GEMINI_LIVE_MODEL, GEMINI_TEXT_MODEL | backend | Optional overrides for the existing models |

All VITE_ values are public in a browser build. Keep both local files out of version control.

Google sign-in now requests a return to `/login` on the current origin. Check that the Supabase Auth redirect allowlist includes the full addresses you use, such as `http://127.0.0.1:5500/login` locally and `https://your-domain.example/login` in production. The old callback path is still accepted by the React app.

Also allow the return paths /login?next=home-farming and /login?next=business-chat on each trusted origin.
