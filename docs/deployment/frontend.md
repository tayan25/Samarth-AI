# Frontend deployment

Configure the public environment variables and run `npm.cmd run build` in `frontend/`. Deploy the contents of `dist/` at the domain root. It contains one `index.html` and the `assets/` directory. Replace any old deployment files so obsolete HTML pages cannot bypass the router.

Vite handles direct links during development and preview. On a production host, serve existing assets normally and internally rewrite unmatched page requests to `/index.html` with HTTP 200. Preserve the requested URL so React Router can select the right page. Keep API and WebSocket traffic separate from that rewrite.

Verify by opening `/revenue` in a fresh tab and refreshing it. An old bookmark such as `/pages/revenue.html` should open that same screen and update the address to `/revenue`.

Confirm the [Supabase login redirect URL](../setup/environment.md), enable HTTPS and verify microphone and location permissions. Use a compatible HTTPS API base so that live chat uses WSS. Test the final deployment with the intended origin.
