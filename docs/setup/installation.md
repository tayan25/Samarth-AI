# Local installation

The verified Windows setup used Node 24, npm 11 and Python 3.13. See [environment settings](environment.md) before starting the services.

In a fresh checkout, run `npm.cmd ci` inside `frontend/`. Use the committed package lock.

Create a local environment in `backend/`. Its requirements file references the shared pinned package list.

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check
```

Follow the [startup instructions](../../README.md). Check the health route and confirm the dashboard redirects a signed-out visitor to login. Use a test account for live checks of the OTP provider, Google redirects and profiles.

## Phone sign-in for Indian mobile numbers

The login page reads the project's public authentication settings. It offers Google login when phone sign-in is disabled or the settings cannot be read. A local development server alone cannot deliver SMS.

1. Choose an SMS provider supported by [Supabase phone authentication](https://supabase.com/docs/guides/auth/phone-login). Confirm Indian delivery, sender registration, template requirements and pricing with the provider.
2. In the Supabase project's Authentication provider settings, configure the Phone provider with the SMS credentials. Keep secrets in Supabase. Use six-digit codes, require verification, review SMS limits and enable Phone sign-in.
3. Reload the login page. Test delivery and expiry on a number you control. Check first-time profile setup, sign-out, sign-in and the intended return page. Existing Google profiles are separate unless their verified phone identity belongs to the same account.

For simulated UI tests after building the frontend, run `$env:PHONE_ONLY='1'; npm.cmd run test:browser` in the frontend PowerShell terminal. Clear the flag afterwards with `Remove-Item Env:PHONE_ONLY`. Tests intercept SMS requests and never create real accounts.
