# Samarth AI

See the [development roadmap](docs/roadmap.md) for phase status, the next task and acceptance checks.

See [installing Samarth and enabling background reminders](docs/deployment/pwa.md). After updating from Phase 16, run `.\.venv\Scripts\python.exe -m pip install -r requirements.txt` in backend before restarting the API.

The [pilot and rollback guide](docs/deployment/pilot.md) covers opt-in feedback, verification, restore rehearsal and cost reporting. Open [pilot feedback](http://127.0.0.1:5500/dashboard?pilot=1#pilot) after signing in.

React JSX and Vite serve the website on [127.0.0.1:5500](http://127.0.0.1:5500/). Python FastAPI runs on [127.0.0.1:8000](http://127.0.0.1:8000/health). Supabase supplies authentication and profile data.

## Start locally

The dependencies and local environment files are already in place on this machine. When the servers are stopped, open two PowerShell terminals in the project root.

**Terminal 1** runs the Python server.

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --no-access-log --ws-max-size 65536 --ws-max-queue 16
```

**Terminal 2** runs the React app.

```powershell
Set-Location frontend
npm.cmd run dev
```

Use the Vite URL. Port 5500 must be free before starting Vite. Use the same host throughout login because localhost and 127.0.0.1 have different browser storage.

React Router serves [login](http://127.0.0.1:5500/login), the [dashboard](http://127.0.0.1:5500/dashboard) and all other pages through one HTML entry. Edit JSX in `frontend/src/features/`. For Google sign-in, allow the new `/login` return URL in Supabase. For production, configure the [single-page hosting fallback](docs/deployment/frontend.md).

- [Installation on another machine](docs/setup/installation.md) and [environment variables](docs/setup/environment.md)
- [Architecture](docs/architecture/overview.md) and [frontend page map](docs/architecture/frontend.md)
- [Python API](docs/architecture/backend.md) and [Supabase](docs/architecture/database.md)
- [Frontend build](docs/deployment/frontend.md) and [backend deployment](docs/deployment/backend.md)

## Verification

Run offline API tests from the project root with the backend dependencies installed.

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m unittest discover -s tests
```

Before deployment, review the [database access checks](supabase/README.md) and [API configuration](docs/deployment/backend.md).

Run in `frontend/` with Chrome installed for browser tests.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run test:browser
```

For a full screenshot comparison, pass the original frontend directory as an argument to the browser tests.

```powershell
npm.cmd run test:browser -- "C:\path\to\original\frontend"
```

The comparison uses Chrome at 1440 × 900 and 390 × 844 with full-page capture. Both versions use the same fonts and images. Motion is disabled, the video iframe has a fixed stand-in, and the tests simulate authentication, profile data, weather, microphone input and AI responses. Differences are saved under `frontend/test-results/`. Browser tests never send real OTPs or write to the live database.
