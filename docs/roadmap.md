# Samarth AI development roadmap

Last reviewed 18 December 2026. Phase 11 needs live market verification and Phase 12 needs field validation. The owner deferred Phase 13 live activation. Leave WhatsApp configuration and messaging paused until requested. Phase 14 runs on the dashboard. Phases 15 and 16 have live private tables. Local expert validation remains open for Phase 16. Phase 17 needs HTTPS deployment and push activation. Phase 18 has a live database and temporary phone preview. Phase 19 has a live database and phone preview. Phase 20 deployment files are ready for rehearsal. Public hosting and SMS are on hold.

**Start here next time.** Read this file and check the working tree. Phase 9 needs a hosted staging rehearsal and a supervised farmer pilot. Include field validation for Phases 4, 6 and 8. Deploy the updated backend and frontend together before public release. Record what passed, remaining blockers and deployment status here. A planned feature does not authorize a production change.

## Phase 1 · Backend and access controls — complete

FastAPI modules, authenticated voice and advisory routes, rate limits, recovery and profile access controls shipped in [8ed3ab7](https://github.com/PrithwishGain/Samarth_ai-assistant/commit/8ed3ab7). Profile permissions were applied and verified in production. Limits are per process. Recheck them before scaling out.

## Phase 2 · Personalization — implemented

The production database has both farm tables and the [approved memory fields](../supabase/migrations/20261214000200_approved_memory.sql). History and approved facts default to off. A [saved chat](../frontend/src/features/profile/components/SavedChat.jsx) uses one selected exchange. Fresh chat omits farm details and memories and saves no history.

### 2A · Verify and release the current work

- [x] Test two synthetic users in isolated PostgreSQL. Save crops, area and irrigation, sign out, then confirm the same values after signing back in. Check that the second account cannot read, change or delete the first account's data.
- [x] Try typed chat, one-tap voice and Live Talk. Verify saving is off by default, incomplete turns are skipped and turning it off stops future saves. Test deletion, including a refresh and a second open tab.
- [x] Make failed saves visible. Test loss of connectivity during a turn and confirm the microphone still stops and no question is replayed.
- [x] Review the local changes, run the [verification commands](../README.md#verification) and record release status. The three SQL migrations were applied directly to production. Check migration tracking before using an automated database push to avoid replaying them.

Starting points are [FarmPanel](../frontend/src/features/profile/components/FarmPanel.jsx), [farmService](../frontend/src/features/profile/services/farmService.js), [chatService](../frontend/src/features/assistant/services/chatService.js), [voice](../backend/samarth/voice.py) and the [history migration](../supabase/migrations/20261214000100_farmer_history.sql).

### 2B · Let farmers choose what Samarth remembers

- [x] Add **Continue this conversation** to a saved exchange. Show the selected context before sending it. Start with one explicit selection to keep private financial and personal details out of unrelated conversations.
- [x] Offer a separate, default-off memory setting for farmer-approved facts. Provide a list where people can correct or forget each fact. Explain what deleting a conversation does to linked memories.
- [x] Retrieve only the signed-in user's selected context. Bound its size, treat it as untrusted text and favor current corrections. Keep a fresh chat available.

**Acceptance test.** Discuss a tomato plant, return tomorrow, choose that exchange and ask “How often should I water it?” Verify that Samarth identifies the plant. Repeat after deletion, in a fresh chat and with another account. None should receive the deleted or unselected context.

Verification used isolated PostgreSQL identities, mocked browser sessions, 14 backend tests, 40 frontend tests and a live Gemini check with a synthetic tomato plant exchange. No real customer accounts were used. Before public release, repeat the sign-out and cross-account flow in a separate hosted staging project with two dedicated accounts.

## Phase 3 · Answers farmers can verify — implemented

- [x] Show available publisher names, links, location and review dates. Ask the voice model to name the publisher.
- [x] Distinguish lookup failures from missing details. Withhold assessments for unmapped benefits. Review anonymous execution separately from document access.
- [x] Add [English, Bengali and Hindi reference cases](api/knowledge.md), including separate tests for outdated and conflicting records.

The React and Python changes for Phases 2 and 3 are tested locally. Deploy together. Phase 3 requires no database migration. The live Gemini voice check returned three references for PM-KISAN. Review model answers periodically because citation presence alone cannot establish factual accuracy.

**Done when** every specific claim in the reference set can be traced to the right source or Samarth clearly says what it could not verify.

## Phase 4 · Voice controls implemented, field checks pending

- [ ] Test on modest Android phones with background noise, mixed languages, long pauses and intermittent mobile data. Start with Bengali, Hindi and English, then check the other supported languages with native speakers.
- [x] Let people interrupt playback, correct an available transcript or switch to text. Show listening, processing and offline states.
- [x] Add optional longer pauses, microphone cleanup and local timing and failure counters by interface language.
- [x] Simulate three Live Talk turns, interruption, a dropped connection, draft recovery and microphone release in Chrome. Verify mixed-language text and three successive Bengali, Hindi and English audio replies from Gemini using synthetic prompts.

See [voice diagnostics and phone checks](api/voice.md). No physical phone was connected during implementation. Browser tests used synthetic tones and mocked replies. Live Gemini testing used text prompts and checked audio and transcription scripts. These checks do not establish speech-recognition quality on real devices. Phase 4 requires no database migration.

**Done when** a farmer can finish three Live Talk turns, interrupt once and recover from a dropped connection without duplicate answers or an active microphone after exit. Record time to first audio and failed turns by language without storing speech.

## Phase 5 · A daily farm plan — implemented

- [x] Add optional sowing dates and separate plots or pots. Connect the existing Home Farming guides and weather feed to a short list of tasks for today.
- [x] Show location, forecast freshness and why each task appears. Let farmers complete, postpone or dismiss tasks. Offer reminders only after opt-in.

The [planner](../frontend/src/features/daily-plan/DailyPlan.jsx) lives below the dashboard's Home Farming slideshow. The six guides can preselect a crop. Custom crops receive general check reminders. Each planting has an independent schedule, due date and latest action. The seven-day calendar projects checks assuming on-time completion. Only an opted-in planting can trigger the dashboard banner. There are no background notifications.

The [database migration](../supabase/migrations/20261214000300_daily_plan.sql) was applied directly to production. Check migration tracking before automated deployment. Deploy the React and FastAPI changes together. A simulated Chrome session covered two crops, reloading, postponing, reminders and narrow layouts. [Database tests](../supabase/tests/daily_plan.sql) use two synthetic identities and a disposable fixture. [Weather tests](../frontend/tests/dailyPlan.test.js) cover stale, incomplete and fallback forecasts. Real-account browser validation remains a release check.

## Phase 6 · Low-data and accessible use — implemented, field checks pending

- [x] Add a low-data preference that reduces photo downloads and animation. Cache public growing guides for offline reading. Exclude private chats, forms and credentials from offline caches.
- [x] Check large text, keyboard navigation, touch targets and accessible names in Chrome across the 13 guide languages.
- [ ] Check real screen reader announcements, keyboard focus, script rendering and touch navigation on phones with native speakers.

Open **Reading settings** beside the language selector. Both switches apply to this browser and persist across sign-ins. Open Home Farming online and wait for the offline reading message. Bookmark the guide URL. Opening it again offline gives a text-only reader for all six guides in the last language saved on the guide page. Voice needs a connection. Browser storage can be cleared or evicted.

Serve the frontend at the site root over HTTPS or localhost with `/guides-sw.js` served as JavaScript. The worker intercepts only Home Farming navigations. The cache contains generated public guide text and links. No account response is stored. This phase needs no database migration. In `frontend`, run `npm.cmd run build`, `npm.cmd run test:access` and `npm.cmd run test:browser`. Repeat sign-out and Back on a shared device before rollout.

**Done when** a previously opened guide works in airplane mode, offline voice shows a clear fallback and signing out leaves no private content visible on a shared phone.

## Phase 7 · Scheme and loan follow-through — production database ready

- [x] Turn advisory results into a saved document checklist, official application link and optional reminder. Allow users to record progress themselves.
- [x] Distinguish user-reported progress from verified submission or approval. Review public website claims against what the app actually does.

Open **Application checklist** from the loan or scheme chat, or visit `/dashboard#applications`. The latest answer and source names can suggest a template. The user chooses the final program. Each account can keep one list each for PM-KISAN, MUDRA, other schemes and other loans. The two general lists cover preparation steps. Dates are Indian civil dates. Optional dashboard reminders remain highlighted until rescheduled, cleared or closed. No background notifications, uploads, bank details, ID numbers, submission checks or applications are sent by this feature.

The [program catalog](../frontend/src/features/applications/programs.js) uses fixed destinations. For [PM-KISAN](https://pmkisan.gov.in/), look for New Farmer Registration. Check the [scheme FAQ](https://pmkisan.gov.in/Documents/FAQPMKISAN.pdf) and current requirements before applying. For MUDRA, choose the business loan option on [JanSamarth](https://www.jansamarth.in/) and check the lender's requirements. See the [government guide](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/sep/doc2025927648901.pdf). [myScheme](https://www.myscheme.gov.in/) helps locate other schemes and their application routes. Recheck destinations before release.

The [migration](../supabase/migrations/20261214000400_application_checklists.sql) passed [two-account tests](../supabase/tests/application_checklists.sql) in disposable PostgreSQL. Applied directly to production on 14 December 2026. Verified owner-only row security, no anonymous access and signed-in progress updates. Check migration tracking before any automated database push. Without the table, the documents and links remain available in read-only mode. Never run the test fixture in production. Browser checks use mocked sessions and cover saving, reloading, resuming after a second OTP sign-in, editing, reminders, deletion, chat entry points, failures and a 320px screen. Run `npm.cmd run build` then `npm.cmd run test:browser` in frontend. Verify sign-out and sign-in with dedicated staging accounts before release.

**Done when** a user can resume a checklist after signing in again, see missing documents and reach the correct official portal without an unsupported promise of approval.

## Phase 8 · Plant photo assistance — implemented, field checks pending

- [x] Let farmers preview a photo, remove location metadata and consent before upload. Ask for crop, symptoms and timing. Avoid retaining photos by default.
- [x] Test blurred inputs and simulated healthy, ambiguous and possible stress responses. Show possible causes and when to seek local expert help.
- [ ] Check real healthy and affected plants with local agricultural experts and consenting participants. Verify translations with native speakers and test entry-level phone cameras.

Open **Plant photo check** in the signed-in dashboard Home Farming section or below a growing guide. See [photo checks](api/plant-photo.md). Chrome verified preview, metadata removal, cancellation, consent, offline behavior and the signed request using a mocked endpoint. The live Gemini check used a synthetic striped pattern and returned unclear. These checks do not measure diagnostic accuracy. No database migration is needed.

**Done when** unclear images prompt a clearer photo or expert referral, and cancelling before upload sends nothing.

## Phase 9 · Pilot and scale — tooling implemented, fieldwork pending

- [x] Automate builds, regression tests, tracked secret checks and disposable database restores. A synthetic checklist survived simulated loss and restore. All four SQL isolation suites passed before and after recovery.
- [x] Test atomic request limits across two Python processes and shared voice leases on a single machine. Activate the shared store per the [backend deployment guide](deployment/backend.md).
- [x] Add opt-in feedback in all 13 languages and a local report for completion, helpfulness, voice failures and INR per completed session. The [pilot guide](deployment/pilot.md) describes the report format, consent and rollback.
- [ ] Rehearse a hosted restore and paired application rollback with dedicated staging accounts. Check provider permissions, review key distribution and load-test the intended deployment.
- [ ] Pilot with a small group of farmers. Measure task completion, voice failures, answer helpfulness and cost per successful session. Collect feedback in the user's language without logging raw conversations.

**Done when** the team has tested rollback, reviewed pilot results and selected the next fixes using observed failures.

## Phase 10 · Smart weather intelligence — implemented

- [x] Add seven local dates, hourly precipitation, temperature, humidity, wind, daylight-based field planning, next-day risk flags and a spoken summary for due guide crops.
- [x] Replace placeholder weather and code-based rain estimates. Suppress local guidance on fallback or stale data.
- [ ] Validate field estimates with local agricultural experts and test native speech voices on target phones. Phase 9 fieldwork remains open.

The [weather guide](api/weather.md) records thresholds and limitations. Deploy the Python and React changes together. No database migration is needed. A live Kolkata request returned seven dates and 168 hourly readings. Browser tests simulate location, weather and speech.

## Phase 11 · Mandi price comparisons — implemented, live verification pending

- [x] Open **Compare mandi prices** below the forecast at `/dashboard#mandi`. Enter two prices in rupees per 100 kg and total trip costs for each market. Estimated proceeds equal price × kilograms ÷ 100 minus the entered costs. The difference compares these estimates. No quotes or costs are saved.
- [x] Connect `GET /mandi?crop=Rice&state=West%20Bengal` to the [government market price API](https://data.gov.in/apis/9ef84268-d588-465a-a308-a864a43d0070). Only English crop and state names are sent as search terms. Show dated modal prices, excluding invalid values and reports outside the latest seven Indian calendar dates. Keep the latest per district, market, variety and grade. Read up to 500 records and display up to 50, newest first. Suppress the comparison for mismatched official reports. A quote edited manually becomes a local quote.
- [ ] Set `DATA_GOV_IN_API_KEY` in the backend environment and restart FastAPI. Never put the key in Vite or Git. Verify prices, units, field names and dates against the [source records](https://data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi) for two markets before launch. Check machine translations with native speakers. Without a key the calculator still works. No Supabase migration is required.

## Phase 12 · AI Crop Recommendation — implemented, field validation pending

- [x] Recommend suitable crops based on soil type, location and climate, available land, water availability, investment budget, growing season and market demand.
- [x] Estimate cultivation costs, time to harvest and potential profitability for each recommendation. Show ranges, assumptions and sources of uncertainty.
- [ ] Validate estimates for representative crops and districts with local experts and farmers. Compare assumptions with local buyer quotes and [official cultivation cost data](https://desagri.gov.in/document-report/cost-of-cultivation-production-related-data/). Review all translations with native speakers.

Open **AI crop recommendations** at `/dashboard#crop-advisor` between weather and mandi prices. The signed-in form sends only the entered plot details and language to Gemini through `POST /crops/recommend`. Samarth does not save these requests. Use the existing backend Gemini key and optionally override `GEMINI_CROP_MODEL` (default `gemini-3.1-flash-lite`). Deploy frontend and backend together. No database migration is needed.

The model proposes up to three options using farmer-reported conditions and demand. It estimates cost and saleable kilograms per acre per cycle, farm-gate rupees per kilogram and days to first harvest. Python scales cost and yield by acres, excludes crops above budget even at the low end and flags possible overruns. The low return combines low yield and price with high cost. The high return reverses those assumptions. These scenarios are not live market observations or statistical confidence intervals. Check transport, borrowing and other expenses separately.

The live synthetic Bengali check returned three structured suggestions. Browser checks use a simulated signed-in session and cover loss display, budget warnings, editing inputs and empty results. These tests verify functionality, not agronomic accuracy.

## Phase 13 · WhatsApp Integration — implemented locally, activation pending

- [x] Support opt-in multilingual questions, voice notes and plant photographs with text replies.
- [x] Add a configurable Contact link, verified webhook and scheduled delivery commands for weather and reviewed scheme templates.
- [ ] Follow the [WhatsApp activation guide](api/whatsapp.md) to configure Meta, public HTTPS, approved templates and scheduling. Verify real devices, languages, opt-out and delivery with consenting recipients. Automated tests simulated provider traffic.

## Phase 14 · Smart Notifications — dashboard implemented

- [x] Show watering checks for opted-in plots and allow one-off or repeating watering, fertilizer and harvest reminders.
- [x] Flag possible heavy rain in the next 24 hours from fresh local forecasts. Reuse Phase 10 weather codes 65 and 82 or hourly rainfall of at least 10 mm. Suppress sample locations and stale forecasts.
- [x] Show active application checklist reminder dates and let users set their own scheme deadlines and loan reminders. Confirm official deadlines independently.
- [ ] Validate translated labels and browser permissions on target phones. Background push belongs to Phase 17.

Open **Smart notifications** below the signed-in dashboard hero at `/dashboard#notifications`. The count includes unmuted due items. Muting applies to the notification center for the current Indian calendar day. Recurring dates advance from completion. Use the farm plan or checklist to edit linked dates. Browser alerts require permission and an open dashboard. They group newly due items and avoid including custom labels in the system notification.

Existing plot and application data still come from Supabase. New custom reminders, muted items and browser preferences use account-specific local storage in this browser. They do not sync across devices and clearing site data removes them. Avoid sensitive information on shared devices. No migration, scheduler or WhatsApp configuration is required.

## Phase 15 · Farm Income & Expense Manager — implemented, production table ready

- [x] Draft expenses by voice and track investments by crop.
- [x] Record harvest sales and calculate profit and loss.
- [x] Provide monthly financial reports and downloadable PDF statements.
- [ ] Review translations and voice recognition with native speakers on target phones. Verify cross-device sync with dedicated test accounts.

Open **Farm income and expenses** between mandi comparisons and the daily plan at `/dashboard#farm-ledger`. Record an expense or sale with the crop, total rupees, date and optional note. Record expense sends up to 20 seconds of audio to Gemini via the signed-in backend. Review the draft before saving. The app does not save audio. A synthetic English recording correctly returned rice and ₹450.

The statement uses recorded sales minus recorded expenses within the selected calendar month. Amounts are summed in integer paise. Use consistent crop names across entries. Grouping normalizes case and spacing but does not translate names. Refresh to load changes from another device. Download PDF renders an image-based statement in the browser so the selected script is preserved. Store downloads privately.

The [ledger migration](../supabase/migrations/20261217000100_farm_ledger.sql) passed [isolation tests](../supabase/tests/farm_ledger.sql) before and after disposable database recovery. Applied directly to Samarth AI production on 17 December 2026. Verified row security, owner policy and blocked anonymous reads. Check migration tracking before automated pushes. Deploy the updated frontend and backend together.

## Phase 16 · Advanced AI Plant Doctor — production database ready

- [x] Analyze up to three plant photographs together and request fresh consent when views change.
- [x] Add a private recovery journal with dated symptoms, photo findings and farmer-rated damage trends. Save only when requested.
- [x] Link general care guidance to university extension sources and offer district-based Krishi Vigyan Kendra searches and the Kisan Call Centre.
- [x] Applied the [observation table](../supabase/migrations/20261217000200_plant_observations.sql) directly to production on 17 December 2026. Verified owner-only row policies and blocked anonymous reads. Check migration tracking before automated pushes.
- [ ] Ask local agricultural experts to review translated care guidance, referral accuracy and real plant outcomes. No individual result is expert-certified.

See the [plant doctor guide](api/plant-photo.md). Browser checks simulate signed-in sessions. A live Gemini check with three synthetic stripe images returned unclear.

## Phase 17 · Installable Mobile Application — implemented, live activation pending

- [x] Add the web app manifest, standalone display, installation controls, brand icons, launch screen and dashboard shortcuts.
- [x] Make six public farming guides available offline from the app start screen. Add opt-in background reminders for saved farm checks and application checklists.
- [ ] Follow the [PWA deployment guide](deployment/pwa.md) to set up HTTPS, VAPID signing and the scheduled worker. Verify installation and delivery on a real Android device. Local custom reminders and rain alerts remain dashboard-only.

## Phase 18 · Farmer Community — implemented

- [x] Signed-in regional discussions, questions, replies, private reporting and author deletion at `/community`.
- [x] Staff-managed agricultural expert badges. See [community operations](deployment/community.md).
- [x] Success stories and posts with 13 language choices and region, topic and language filters.
- [x] Migration 20261217000300 applied directly to live Supabase after isolation tests. Check migration history before automated deployment. Mobile flows tested using simulated accounts.
- [ ] Assign report reviewers, verify participating experts and pilot with real accounts before rollout.

## Phase 19 · Admin Dashboard — implemented

- [x] Build a separate dashboard accessible exclusively to the Samarth team.
- [x] Show registered user statistics, daily active users and popular languages.
- [x] Track AI usage, estimated API costs and failed requests.
- [x] Review user feedback and monitor system health.

See [team access and metrics](deployment/team.md). Live tables and functions applied after eight isolation suites. Staff access requires explicit assignment. Provider billing reconciliation and a retention schedule remain open.

## Phase 20 · Production Deployment — prepared locally

- [x] Prepare [single-host deployment files and runbook](deployment/production.md), encrypted public-schema export, CI smoke test and offline load rehearsal. Keep Google sign-in.

- [ ] Deploy the public frontend and backend with a custom domain and HTTPS.
- [ ] Secure authentication and activate live SMS OTP integration.
- [ ] Set up database backups.
- [ ] Optimize performance, conduct a security audit and run load tests.

## Phase 21 · Visual redesign — implemented locally

Shared styling in frontend/src/styles/finish.css adds layered cream cards, matching service icons, translucent navigation, textured dark sections and subtle photo overlays. The original palette, typography and sharp hero boundary remain. The design was accepted and its temporary undo branch removed.

## Phase 22 · Intelligent Ask Samarth orb — implemented locally

Shared voice feedback for both main orbs and the floating control uses the existing microphone and playback streams. Idle glow, gold processing, green Live Talk and amber errors follow session state. Motion stops under reduced motion preferences. Simulated audio tests cover input and playback levels, hands-free turns, interruption and microphone release. Validate with a real phone before launch.

## Phase 23 · Dashboard redesign — implemented locally

The signed-in overview uses India time, the user's first name, local weather, scheduled tasks and unmuted reminders. A suggested next step links to the relevant tool. Six shortcuts and an expandable menu lead to the existing tools. The three most recently used tools and their timestamps are stored per account in session storage. No new database tables. The local undo/phase-23-before branch preserves Phase 22 at be599ac.

## Phase 24 · Website animations — implemented locally

Short page fades, one-time scroll reveals, card lift and press feedback, expandable panels, dashboard counters, photo zoom and loading placeholders. Reduced motion and data-saving mode skip the new effects. Slideshow pause also freezes zoom. Accordion height animation uses progressive enhancement. The previous botanical styling remains in place.

## Phase 25 · Mobile app experience — implemented locally

At widths up to 760px, signed-in screens use a five-action bottom bar with Home, More tools, Ask Samarth, Live Talk and My Profile. The public landing, login, onboarding and dedicated business conversation retain their own controls. Tools, reading settings and voice editing use bottom sheets. Dashboard shortcuts scroll horizontally. The bottom voice controls open a full-screen conversation and reuse the current voice session. Vibration is optional and respects reduced motion. Browser simulations passed. Check real Android vibration, keyboard, safe areas and installed mode during the phone pilot.

## Phase 26 · Dark mode — implemented locally

Reading settings offers Light, Dark and System in all 13 interface languages. System follows the device by default. Manual choices persist in this browser and update cached offline guides. Browser checks cover theme switching, persistence and the offline reader.

## Phase 27 · Professional landing page — implemented locally

The public page uses the existing rural photo collection with revised framing, typography and contrast. Selecting a service reveals a sample question and steps without sending a request. Counts come from the interface language registry, featured services and home-growing guides. Navigation links to the installation section, which uses the existing browser prompt and manual instructions. Footer links provide shortcuts to sections and login. Desktop and mobile browser tests cover the previews and installation fallback. Confirm native installation on a real phone before launch.

## Phase 28 · Accessibility and performance — implemented locally

Reading settings combines large text, high contrast, and Data Saver with all three themes. These choices stay in the browser. Data Saver reduces photos and motion together. It defaults on when the browser reports Save-Data. Regional scripts use roomier line spacing, and offline guides retain the selected contrast and type size.

The frontend npm dev and build scripts generate responsive WebP photos with Sharp. Generated files are ignored by Git. Run npm ci after pulling dependency changes. Browser checks cover all 13 languages in the mobile guide, keyboard controls, offline reading, photo selection, motion and mobile voice navigation. Real-device and screen-reader evaluation with farmers remains pending.

## Phase 29 · Page-aware answers — implemented locally

Voice, Live Talk, typed questions and file analysis use a limited page snapshot. Reading settings → Use current page for answers controls this feature, on by default. The snapshot includes supported page and dashboard tool identifiers, the selected plant, visible scheme cards or selected forecast figures when available. The backend supplies approved descriptions. Changing context starts a new model session for the next turn. No arbitrary screen text, form fields, private records, coordinates or URL parameters are read by this feature. Login and admin are excluded. Existing submitted advisory forms and optional farmer memory are handled separately.

## Phase 30 · Personalized farmer intelligence — implemented locally

My Profile → My farm → Personalized recommendations offers two default-off permissions for this account in this browser. Farmers can preview and share district, state and occupation or the next eight crop check dates from Daily farm plan. Only the switches and a plan revision marker are stored locally by this feature. Existing Supabase owner-scoped reads supply the selected details for voice, typed conversations and file analysis. The backend marks overdue, current and upcoming checks using India time. Starting a fresh chat excludes this snapshot. Disabling a permission affects future requests and does not delete past answers. No schema migration is needed.

## Phase 31 · Form and screen awareness — implemented locally

Focus a supported control and open Ask Samarth. The floating panel shows the field label. Each question uses its identifier and any browser validation category. Public choices are limited to loan purpose, business type, crop picker and check interval. Typed values, financial selections and raw error messages are excluded. The existing page-awareness switch disables field help too. Submitting an advisory form remains a separate action.

Supported forms include starting a business, loan support, government schemes, crop recommendations, daily plan, farm ledger and mandi search. Leaving a field offscreen or navigating away clears the hint. No screen capture or automatic form submission is involved.

## Phase 32 · Voice navigation — implemented locally

Use Ask Samarth, Live Talk or the chat bar. Try “Open weather”, “Go to plant doctor”, “আবহাওয়া খোলো” or “मौसम खोलो”. Dashboard tools use the same destinations as Quick navigation. The landing page supports sections such as Services and How it works. A page change asks for confirmation. Jumping within a page closes the voice panel and focuses the section. Navigation ends Live Talk.

Voice commands rely on the existing AI transcription service and run after the complete turn. Typed commands are matched locally. Only explicit commands with registered destinations are recognized. Use the displayed label and an opening verb. Recognition varies by language and transcription. Commands cannot open arbitrary URLs, submit forms or edit records.

## Phase 33 · Confirmed farm actions — implemented locally

On the signed-in dashboard, open Farm actions in the chat or say or type “Mark task done”, “Postpone task until tomorrow”, “Turn on plot reminders” or “Turn off plot reminders”. The translated menu labels work as commands too. Speech uses the existing transcription service. An explicit command ends Live Talk and opens a local review. Choose the planting and check the date and proposed result. Only Confirm change writes to the existing farm_plots table. Cancel or Escape leaves the plan unchanged.

Checks must be due. Reminders apply to the selected plot on the dashboard. The update checks the account, planting, due date, interval, crop, label and previous reminder setting. If a save fails, check the current plan before starting another review. There is no automatic retry, spoken approval, deletion, application submission or financial transaction. No migration is required.

## Phase 34 · Proactive assistance — implemented locally

The dashboard uses local rules to suggest a next step. Fresh forecast risks for the next 24 hours come first, followed by reminders due through tomorrow, with loan and scheme reminders prioritized within each group. A scheduled care check includes a soil moisture cue when the short-term rain probability reaches 70%. Muted reminders are excluded. Farmers without a plot can start their first planting.

Open the suggested section, browse with Next, or use Ask Samarth to prepare an editable question. Existing drafts take precedence. The suggestion does not automatically send a message or include private plot labels in the draft. Sending a question uses the usual assistant preferences. Hide for today saves only the farm date per account in this browser. Show suggestions restores the card. This choice leaves notifications and farm records unchanged. No migration or background AI calls are required.

## Phase 35 · Advanced conversational memory — implemented, live table ready

My Profile → My farm → My memories controls use of saved facts and approved conversation memories. Save the switch first. Open Conversation memories (/memories) to add, search, correct, expire or delete dated notes. Forgetting all dated notes leaves the five existing saved facts and separate chat history intact. Disabling memory keeps notes available for deletion. Expiration excludes a note from new lookups at the start of that date in India. It does not erase the stored note.

With memory enabled, Ask Samarth offers review after supported short English, Bengali or Hindi farm statements. Candidates stay in the session until reviewed. Saving is explicit. Dismissing a suggestion does not change independent chat-history settings. All interface languages support manual notes. The voice model can request a keyword lookup in the original note language. The server uses the verified owner and current opt-in, a maximum of 100 recent active notes in the date range and up to five results. Last week means the previous Monday through Sunday. No automatic import of transcripts or observations. Fresh sessions omit the tool. Already delivered replies are not retroactively erased.

Migration 20261219000100_conversation_memories.sql applied to the linked production database via db query. Verify migration tracking before a later bulk migration. Run npm run test:restore and the MEMORY_ONLY browser test in frontend, plus the backend unittest suite. Test model tool selection with a consenting account before relying on real speech.

## Phase 36 — Guided form filling

Loan Support and Start a Business share a localized registry and a temporary React draft. Choose “Help me fill this form” or use that command in Ask Samarth on either page. Say or type “Answer” followed by a value, then check the suggestion and choose Next. The guide accepts exact translated choices and conservative rupee ranges. For ambiguous amounts select a range manually.

Review, edit or deselect each proposed answer. Apply changes locally, then use Undo until the next manual edit. Only the original form button continues to advisory chat. There is no portal submission, automatic income inference, document import, profile lookup or new database storage. Spoken answers still use the existing voice service. The local guide never forwards form values to a model.

Run frontend lint, unit tests, build and the FIELD_ONLY browser test. Check microphone recognition with consenting speakers and review regional translations before rollout.

## Checks for every phase

Keep React JSX, FastAPI and Supabase compatible. Reuse the existing dashboard theme and language selector. Translate new labels across all 13 interface languages. Test mobile and desktop, signed-in and signed-out flows, and failures. Keep credentials and real conversations out of Git and test fixtures. Leave the Info directory untouched.
