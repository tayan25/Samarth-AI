# WhatsApp integration

Phase 13 uses Meta WhatsApp Cloud API and the existing Gemini key. It is off until configured. No Supabase migration or website login is needed. A WhatsApp number cannot access website accounts or private farm history.

## Configure a test number

1. In Meta's developer console, configure WhatsApp for a business app. Use a test phone number and an authorized recipient first. See [Meta Cloud API](https://www.postman.com/meta/whatsapp-business-platform/documentation/wlk6lh4/whatsapp-cloud-api) and [webhook verification](https://developers.facebook.com/docs/graph-api/webhooks/getting-started).
2. Set backend secrets in the server environment or backend/.env. WA_APP_SECRET is the Meta app secret. WA_VERIFY_TOKEN is a private random string you choose and enter in Meta. WA_ACCESS_TOKEN needs WhatsApp messaging permission. WA_PHONE_ID is the numeric phone number ID. WA_GRAPH_VERSION is the supported version selected for the app, including the leading v. WA_MODEL optionally overrides gemini-3.1-flash-lite.
3. Restart FastAPI on one worker with access logs disabled. Publish /whatsapp/webhook over HTTPS for GET and POST. Preserve the raw request body and X-Hub-Signature-256 header. Disable query, header and body logging at the proxy too. Register the callback URL with WA_VERIFY_TOKEN and subscribe the app to the business account's messages field.
4. Set VITE_WHATSAPP_NUMBER in frontend/.env to the public business number including country code, digits only. Restart Vite or rebuild. The Contact section opens WhatsApp with HELP and the current language code. Never put Meta secrets in frontend variables.
5. Using a consenting test recipient, send HELP, then START bn. Test a Bengali question, a follow-up, a voice note and a plant photograph. Try STOP and confirm a new question returns the consent notice. Check delivery status in Meta before enabling the website link publicly.

## Chat and privacy

- START or START hi enables AI processing for subsequent questions. LANG followed by an interface language code changes the preference. Gemini answers in the question language with the preference as fallback. Onboarding is translated into Bengali and Hindi with English fallback. Other operational confirmations use English. Voice notes and photos receive text replies. A photo result is preliminary.
- Keep attachments below 5 MiB. Images are resized and metadata removed before forwarding. Only supported media from lookaside.fbsbx.com are downloaded. Test actual audio codecs and delivery hosts for your Meta account.
- WEATHER followed within ten minutes by a village location pin stores coordinates rounded to two decimals for forecast alerts. The weather service contacts Open-Meteo and reverse geocoding services. SCHEMES enables reviewed announcements. STOP removes both subscriptions, the contact and in-memory context.
- Protect the host disk. The local SQLite file backend/whatsapp.sqlite3 contains phone numbers, consent timestamps, language and optional rounded coordinates. Override WA_DATABASE with an absolute path on a persistent, access-restricted volume shared by the server and scheduler. Hashed receipt IDs are pruned on new claims after eight days. Two recent exchanges are held in process memory for up to ten minutes of inactivity. No raw media is saved by the app. STOP cannot erase provider records.
- Background processing is best effort. Interrupted jobs may be lost after webhook acknowledgement. Review provider retention, add a durable queue and monitor delivery failures before scaling.

## Scheduled notifications

Create [approved templates](https://www.postman.com/meta/whatsapp-business-platform/request/o65u5m5/send-message-template-text) in WhatsApp Manager. Set WA_TEMPLATE_LANGUAGE to the approved locale. The sender currently uses one configured template language per deployment.

- WA_WEATHER_TEMPLATE takes two positional body values for next 24-hour maximum rain chance (%) and maximum temperature (°C), in that order. Include a STOP instruction and clarify these are forecasts. The sender checks for at least 80% probability or 40°C in fresh forecast data. These are app thresholds, not official warnings.
- WA_SCHEMES_TEMPLATE is a static approved announcement containing the verified update, official link, applicable dates and STOP instruction. Review it before each campaign and set WA_SCHEMES_DATE to the intended Indian date (YYYY-MM-DD). The sender does not scrape or invent new scheme announcements.

From backend, preview eligibility without sending anything.

```powershell
.\.venv\Scripts\python.exe whatsapp_alerts.py weather
.\.venv\Scripts\python.exe whatsapp_alerts.py schemes
```

After approval, configure your scheduler to run the weather command hourly and the scheme command on the reviewed date with the additional --send flag. One acceptance per recipient, topic and Indian calendar day is recorded. Check Meta for final delivery. No scheduler is installed automatically. Pause the scheduler before disabling the webhook so users can still opt out.
