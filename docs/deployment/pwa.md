# Install Samarth AI

Serve the frontend over HTTPS with the manifest, icons and /guides-sw.js served as actual static files at the site root. Keep the worker revalidatable. Serve the API over HTTPS too and add the frontend origin to FRONTEND_ORIGINS. Development on 127.0.0.1 works on the computer running the server. A phone's loopback address points to the phone.

In Chrome on Android, open the site, choose **Reading settings → Install Samarth AI** and confirm the browser prompt. If no prompt appears, try the browser menu's install or home screen option. Browser support varies. Android uses the manifest name, green background and maskable icon for launch. The page also shows the brand while React starts. Rebuild the icons from the existing mark with `node scripts/app-icons.mjs` in frontend with Chrome installed.

After an online visit, open Home Farming and wait for offline guides to be ready. Switch to airplane mode and relaunch from the icon. The home, dashboard and home farming routes can fall back to six public guides in the last saved language. The worker does not cache accounts, audio, photos, network responses or private financial data. Browser storage can be cleared or evicted. Login, voice, live data and other pages require connectivity. Reconnect and tap Home to return.

## Optional background reminders

1. In backend, install `requirements.txt` in the virtual environment. Generate one P-256 key with `.\.venv\Scripts\python.exe generate_push_key.py` on the server. It writes a new file in your home directory and refuses to overwrite one. Keep the PEM private, outside Git and backed up. Preserve it across deploys.
2. Put the printed VAPID_KEY_FILE path and VAPID_CONTACT=mailto: followed by a monitored email address in the backend environment. Restart FastAPI. Never copy the private key to Vite. The browser reads only the public key from /push/key.
3. Use a single persistent host. Set PUSH_DATABASE to a protected absolute SQLite path shared by API and worker or use backend/push.sqlite3. Keep this file private. It holds user IDs, device endpoints, encryption parameters and last delivery date. No Supabase migration is required.
4. Sign in and choose Smart notifications → Enable background reminders. Grant permission on that device. Turn off background reminders before switching accounts. Sign-out also attempts to unsubscribe the browser. The worker drops registrations rejected as expired. The current allowlist covers Chrome FCM, Mozilla and Apple push endpoints.
5. Preview eligible devices with `.\.venv\Scripts\python.exe push_reminders.py`. To activate delivery, schedule the same command with `--send` hourly during daytime Indian hours. Run it from backend with the same configuration. No scheduled task is installed automatically. Stop the task to pause delivery.
6. Test with one consenting account and an opted-in farm plot or open checklist due today. Close the app, run the worker and check for a generic reminder. Tapping it opens the dashboard notification center. A successful provider response means acceptance, not confirmed delivery. Verify opt-out, blocked permissions and expired subscriptions on a physical phone.

The worker sends at most one accepted reminder per registered endpoint per Indian calendar day. It uses saved Supabase farm checks and application reminders. Local custom dates, the dashboard mute control and location-dependent rain warnings remain on-device. Push delivery requires internet access and browser support. No real notifications are sent by automated tests.

## Verification

Run `npm.cmd run build`, `npm.cmd run test:access` and `npm.cmd run test:browser` in frontend. Run `.\.venv\Scripts\python.exe -m unittest discover -s tests` in backend. Tests simulate the installation prompt and push provider. The offline reader uses a real Chrome service worker.
