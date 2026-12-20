# Phase 20 deployment rehearsal

Prepared 18 December 2026. No production host, domain, certificates, scheduled backup or live SMS service was provisioned. Use one dedicated Linux Docker host with Compose v2 and the existing Supabase project. Keep Google sign-in. WhatsApp remains paused.

## Rehearse first

Run the **Deployment rehearsal** GitHub workflow on a disposable runner. It builds both targets and tests routing with a local CA and fake credentials. Never run deploy/smoke.sh on a live host. Run the regular verification workflow too. Review dependency advisories, patch and pin release images by digest before launch. Record the release commit and retain both prior images. Reconcile manually applied Supabase migrations against live history before any migration command. This deployment never runs migrations automatically.

## Prepare the host

1. Point the chosen hostname directly at the host. Open TCP 80 and 443. Preserve Caddy's data volume for certificate renewal. Do not add another proxy without reviewing forwarded IP handling. The API trusts only Caddy at 172.28.74.2. If the subnet conflicts, change the address in both compose.yaml and Dockerfile. Never publish port 8000.
2. From the repository root copy deploy/.env.example to deploy/.env on the host with owner-only permissions. Supply DOMAIN as a bare lowercase host, PROJECT_REF as the Supabase project identifier and PUBLISHABLE_KEY as its public sb_publishable_ key. Only the API receives SUPABASE_SERVICE_ROLE_KEY and GEMINI_API_KEY. Restrict Docker access. Do not log rendered Compose configuration or upload .env files.
3. In Supabase Auth set the site URL to the HTTPS origin and allow the exact /login callback and required login query variants for this host. Verify Google OAuth with a test account on staging. Keep phone authentication disabled until an SMS provider is configured. Check admin revocation, member isolation, consent and account deletion. Review [team reporting](team.md) and [community operations](community.md). Configure [push](pwa.md) separately if needed.
4. Run these commands from the release root on the target host only after authorization.

```sh
chmod 600 deploy/.env
docker compose --env-file deploy/.env -f deploy/compose.yaml config -q
docker compose --env-file deploy/.env -f deploy/compose.yaml up -d --build --wait
docker compose --env-file deploy/.env -f deploy/compose.yaml ps
```

Verify HTTPS, /health, dashboard refresh, Google sign-in, WSS voice, uploads, logout and PWA install on an Android phone. Check certificates, console policy violations, 4xx/5xx counts, storage and latency. Confirm that no raw query strings, tokens, uploads or conversation details reach logs. The API health check covers process availability only. Before public release, rehearse load on authorised staging with synthetic accounts and mocked providers. Keep a single API worker until shared limits and capacity are validated.

## Recovery

Enable managed Supabase backups appropriate to the project and confirm the restore window. Back up storage objects separately. The optional deploy/backup.sh exports only the public schema and data. It omits Auth, storage, roles and grants and cannot restore the full project alone. Keep archives private because they include farmer data.

On a separate Linux runner install compatible pg_dump and age. Supply PGHOST, PGUSER, PGDATABASE, PGPORT, PGPASSFILE (mode 600), PGSSLROOTCERT, AGE_RECIPIENT (public encryption recipient) and BACKUP_DIR (absolute private directory outside the repository) through the scheduler. Use the direct database connection or session pooler. Keep the decryption identity offline. Run bash deploy/backup.sh daily after testing. Alert on failure or missed runs and copy the encrypted output and checksum to restricted off-site storage. Set retention and deletion rules before enabling the job.

Verify checksums and decrypt only into an isolated recovery environment. Test pg_restore with --no-owner --no-acl --exit-on-error against a disposable compatible database with required Auth dependencies and roles. Reconcile grants and policies, test with two accounts and record recovery time. Never test a restore on production.

For an application rollback, redeploy the previous release with its matching public build configuration and unchanged certificates. Do not use down --volumes. Database rollback requires a separate reviewed recovery plan.

## Local evidence

A fixture production build, shell syntax checks, dependency consistency, npm production audit, tracked secret check and disposable database recovery passed. Run python deploy/load.py in the backend environment for 500 in-process requests including 90 authentication refusals and 150 throttled requests. This excludes public TLS, database calls, model latency and voice concurrency. Docker, real encrypted backups, end-to-end Google login and independent security review remain launch gates.
