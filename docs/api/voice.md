# Voice transport

Voice and typed chat open `/ws/voice` on demand from an allowed browser origin. Do not include a query string. Within eight seconds the browser sends a JSON object with `type` set to `auth`, the current Supabase `access_token` and an optional `context` object containing the advisory form fields. The server verifies the session before opening Gemini. Wait for `connected` before sending input. Never log the handshake or message bodies.

The browser sends activity_start, raw mono 16 kHz PCM16 frames, then audio_end. It keeps the connection between turns. Responses use transcript, assistant_transcript, tool_call and turn_complete events alongside 24 kHz binary audio. Leaving the page releases the microphone and audio contexts.

Close codes include 4401 for sign-in, 4429 for throttling, 1008 for invalid input and 1011 for interrupted sessions. The browser retries one transient startup failure before sending a turn. Later failures require a fresh tap or submission. Questions and microphone audio are never replayed automatically.

## Voice modes

The optional handshake fields are `farm` (crops, area and irrigation), `facts` (up to five farmer-approved strings of 160 characters) and `exchange_id` (one UUID). Only a deliberate continuation sends an exchange ID. FastAPI verifies the owner and loads at most 1,200 question and 2,000 answer characters. Missing or inaccessible entries close the connection with 1008. Current corrections override saved context.

Fresh chat omits all three fields and skips history storage. Otherwise, when saving is enabled, the browser saves completed question and answer text only. History and approved facts are independent. To erase a fact, select Forget and Save changes. Closing a conversation releases its audio session.

Tapping the orb starts one question by default. The browser submits the question after a pause and releases the microphone. Tap again to ask another question.

Live Talk keeps one conversation open. During each reply the browser disables the microphone track and sends no microphone audio. It waits for both the server's `turn_complete` event and the end of local audio playback, then waits another 350 ms for echo to fade before listening again.

End live talk releases the microphone and closes the voice connection. Leaving the page, hiding the tab, losing the connection or waiting 30 seconds without speech also ends Live Talk. Starting another live session requires a new tap.

## Interruption and recovery

During a response, **Interrupt and speak** or tapping the orb stops playback and starts a new microphone turn. If Gemini has finished generating the reply, Samarth can reuse the connection. If generation is still underway, Samarth closes that stream before starting a new one. In this case the previous unsaved conversational context may be lost. **Stop reply** cancels without starting another recording.

**Longer pauses** changes the silence threshold from 1.2 to 2.5 seconds for the current assistant. It can be toggled during a question. Browser echo cancellation, noise suppression and automatic gain are requested when opening the microphone.

**Edit question** copies the most recent available question into a draft. Editing sends a new turn only after the user presses Send. It does not modify a prior history entry. **Type instead** works when no transcript is available. Closing the editor retains a draft in memory while that assistant is mounted. Reloading or leaving the page discards drafts. If the connection fails before transcription, the app cannot recover the missing speech.

Going offline cancels capture and playback. Reconnecting enables explicit retry. A connection failure cannot automatically resubmit a question. Closing the floating panel cancels capture without treating the close button as a manual submit.

## Local diagnostics

The browser stores aggregate counters in the current tab's session storage under `samarth.voice.metrics.v1`. The key for each row is the selected interface language at the start of the voice turn. No speech recognition is used to identify the spoken language. The counters do not include audio, text, timestamps or user IDs. They are separate from opt-in conversation history. No counters are uploaded.

- `turns` counts completed or failed voice attempts. Deliberate cancellations and silence are excluded.
- `failed` counts failed voice attempts, including microphone and connection errors.
- `audioTurns` counts attempts that received at least one audio chunk. Divide `totalFirstAudioMs` by this value when nonzero for mean milliseconds between the end of speech submission and receipt of the first audio chunk. This is not speaker output latency.

## Physical phone acceptance check

Use a secure test deployment, a test account and fictional questions. Record the device, browser, selected language, successful turns, failures and average delay. Keep transcripts and recordings out of test reports.

1. On a modest Android phone, ask three successive questions with Live Talk in a quiet room and again near a fan. Try Bengali, Hindi and English, then repeat with native speakers for the other supported languages.
2. Include a mixed-language question and a two-second mid-sentence pause with Longer pauses enabled. Confirm that only one request is submitted.
3. Interrupt one answer, ask a follow-up, then stop the reply. Confirm that playback ends promptly and no old reply overlaps the next one.
4. Edit a transcript, go offline, reconnect and submit once. Drop the connection during recording and confirm the microphone indicator turns off. Repeat after switching tabs, closing the panel and leaving the page.
5. Compare the per-language counters before and after. Report a missing transcript separately from an incorrectly recognized question.
