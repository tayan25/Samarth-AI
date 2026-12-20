# Phase 9 pilot and rollback

## Release checks

The GitHub Actions workflow runs on pushes and pull requests with read-only repository permissions. It uses simulated sessions, no deployment credentials and an isolated database. A successful workflow does not publish the site or change Supabase.

Run these checks from the repository root with the backend and frontend dependencies installed. Use the same revision of both services. Run the local build with the intended frontend environment before serving it.

```powershell
backend\.venv\Scripts\python.exe scripts/check_secrets.py
Set-Location backend
.\.venv\Scripts\python.exe -m unittest discover -s tests
Set-Location ../frontend
npm.cmd ci
npm.cmd run lint
npm.cmd test
npm.cmd run test:restore
npm.cmd run build
npm.cmd run test:access
npm.cmd run test:browser
```

The restore test uses a disposable PostgreSQL instance in memory. It applies the five migrations to synthetic tables, checks access, snapshots the database, deletes a synthetic user, restores into a new instance and verifies the checklist and permissions. The test fixture must never be loaded into a live project.

Before public rollout, use a separate hosted staging project. Rehearse a restore from an approved staging backup into an empty destination. Verify auth, storage, migration history, row counts, two-account isolation and sign-in. Record elapsed time, recovery point and failures. Do not replay migrations already applied manually. Keep the previous working frontend build and Python environment together. On regression, stop pilot intake, return traffic to that pair and check login, voice, guides and saved checklists. Phases 8 and 9 have no Supabase schema changes. Preserve existing user rows. The disposable restore is independent of this hosted rehearsal.

## Secrets and logs

The tracked-file check detects selected credential patterns and sensitive paths. It does not inspect past commits, decrypt files or replace credential rotation. The two existing encrypted environment bundles are still tracked. Keep their decryption key outside the repository, distribute individual credentials via a secret manager and rotate shared secrets when access changes. Use only publishable configuration in Vite. Restrict backend environment and limiter files to the service account. Disable proxy and application logging of request bodies, tokens and query strings. No raw recordings, transcripts, plant images or participant reports belong in CI.

## Run a small supervised pilot

1. Obtain consent from a small group of farmers in their language. Use dedicated pilot accounts, keep history off and use a separate billing window. Explain that normal voice and photo features contact external providers. Feedback remains local until the participant chooses to share a file.
2. Sign in, open [pilot feedback](http://127.0.0.1:5500/dashboard?pilot=1#pilot) on the local build or the equivalent staging path, choose a task and select **Start pilot**. No feedback panel appears on a normal fresh dashboard.
3. Try one task per session. Ask a voice question and recover from an interruption, complete a farm check, resume an application checklist, or inspect a consenting participant's plant photo. Return to the dashboard in the same tab without reloading. Record whether the task was completed. The helpfulness question is optional. Cancel, reload or sign out to discard the in-memory session.
4. **Download feedback** creates a JSON file with a random session identifier, format version, selected task, interface language at export, two ratings and voice turn and failure counts. Cancelled turns are excluded. No identifiers from the account or message contents are collected by this report. Only collect files participants voluntarily share. Move them off shared phones with permission, restrict access and remove them after review.
5. Put the selected files into an ignored `pilot-reports` directory. Use the measured total cost in rupees for these sessions. The following amount is illustrative.

```powershell
backend\.venv\Scripts\python.exe backend/pilot_report.py pilot-reports --cost-inr 125.00
```

The report groups counts by task and interface language. Divide completions by sessions, failed voice turns by voice turns, and helpful answers by rated answers. Leave ratios undefined for zero denominators. Cost per success uses self-reported completions. Missing exports can bias results. Do not publish small identifiable groups.

## Decision log

No real participants or hosted recovery results have been recorded yet. Record the build, group size, devices, language coverage, aggregate results, consented feedback themes, recovery time and cost window. Pause rollout on privacy failures, incorrect application claims or misleading plant suggestions. Prioritize fixes from observed failures and repeat affected checks before expanding.
