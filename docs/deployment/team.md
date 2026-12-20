# Team dashboard

Sign in and open /admin or use Team dashboard beside the answer rating on the signed-in dashboard. The staff console is in English. Its entry label and farmer feedback controls use the site language.

## Access

A trusted Supabase operator must confirm account ownership and insert the intended Auth UUID into public.team_admins.user_id using the SQL editor. Remove that row to revoke future reads. Refresh after changes. Already displayed figures can remain visible until refresh or sign-out. Never grant raw table privileges to web users. Access to this report does not grant moderation or database privileges.

Migration 20261217000500 also supports one-time invitations. Staff can reserve an exact lowercase email in team_invites with an expiry. The next signed-in visit checks that both the confirmed Auth email and a verified Google identity match, then consumes the invitation and assigns the UUID atomically. No email is sent. Remove pending invitations to cancel, and remove the team_admins row to revoke an activated seat. Expiry applies only to redemption.

## Definitions

- Accounts counts current Auth records. Activity begins with the updated frontend. Each visible signed-in visit stores a date-specific hash of the account ID, last interface language and optional yes/no rating. These are pseudonymous records. Daily counts and windows use India time. Language counts sum visitor-days, so the same person may appear on multiple days.
- Ratings replace an earlier rating for the same day. They have no transcript or answer ID. The separate pilot export remains local.
- Request totals cover advice, photo analysis, crop comparison, ledger drafting, weather, market prices, knowledge search and voice. Failed requests include HTTP errors and abnormal server WebSocket closures. An AI attempt counts a generation attempt or live connection attempt, not each spoken turn. Counters are best effort and can miss events during overload or outages. They exclude embeddings, WhatsApp, direct Supabase calls and provider retries.
- Enter average rupee costs from provider billing for each feature. Estimates reset on refresh. Reconcile against invoices before budgeting.
- Database status reflects a successful report query. API health probes /health on refresh. Neither tests external providers.

Migration 20261217000400 was applied directly. Check migration history before a future automated push. Set a retention schedule for team_activity before public launch.
