# Plant photo checks

Install the updated backend requirements, including Pillow, and restart FastAPI. Use the existing backend Gemini key. The optional backend setting `GEMINI_PHOTO_MODEL` defaults to `gemini-3.1-flash-lite` independently of voice and text models. Deploy both the React build and backend. Keep request bodies out of logs and allow a 6,100,000 byte JSON request through the proxy.

## Data flow

1. The signed-in user chooses one to three distinct JPG, PNG or WebP views up to 12 MiB each. The browser draws each photo onto a canvas and previews a JPEG of at most 1280 pixels on its longest side, or 768 in low-data mode. The shortest side must be at least 160 pixels. Original filename and metadata stay out of the request. Visible text, faces and landmarks can still reveal personal information.
2. The user supplies crop, observations and timing, checks the consent box and presses **Check photo**. Changes require fresh consent. Cancelling before submission sends nothing. Closing after submission cannot recall a request already sent.
3. `POST /plants/check` requires a Supabase bearer session. JSON fields are `crop` (80 characters), `symptoms` (400), `since` (80), `consent` (true) and `jpeg` (base64 without a data URL prefix). The server checks dimensions, decodes pixels, drops metadata and rejects very low detail before contacting Gemini. Six attempts per minute per account share the existing authenticated limits. Four checks may run concurrently per process.
4. An optional `views` array accepts up to two additional base64 JPEGs. Each encoded image is limited to 2,000,000 characters. Samarth sends the re-encoded images and three text fields to Google Gemini in one request. Samarth does not store photos. Provider processing and retention depend on the Google account terms.
5. The result is one of `unclear`, `healthy`, `uncertain`, `pests`, `water`, `spots` or `nutrients`. The UI uses localized guidance for these labels and recommends a clearer image or expert review as appropriate. Do not treat these labels as confirmed diagnoses.

## Follow-up

Open Plant doctor on the dashboard or a growing guide. Saving an observation separately records the plant label, crop, symptoms, finding, visible damage rating and server timestamp. Reuse the same label and crop for follow-ups. Ratings are compared to the previous observation in the same group. Different spellings or translations can create separate groups. A changing rating does not establish disease progression or recovery clinically. Users can delete their records. The private journal requires the Phase 16 Supabase migration. Photo analysis works independently.

Care cards summarize University of Minnesota Extension guidance on [plant disease prevention](https://extension.umn.edu/agriculture/specialty-crops/vegetable-farming/preventing-plant-diseases-on-farms) and [aphid monitoring](https://extension.umn.edu/garden-and-home/yard-and-garden/yard-and-garden-insects/aphids). Confirm local suitability. District searches open Google Maps only when clicked. Check listings with the [Kisan Call Centre](https://dackkms.gov.in/account/aboutus.aspx) before travelling.

## Checks

Run the backend unit suite from the backend directory. In frontend run `npm.cmd run build`, then `$env:PHOTO_ONLY='1'; npm.cmd run test:browser` in PowerShell for the isolated Chrome flow. Clear the variable before running the complete suite.
