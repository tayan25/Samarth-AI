# Interface languages

English is the source language. The picker also offers Assamese, Bengali, Gujarati, Hindi, Kannada, Malayalam, Marathi, Meitei (Manipuri), Odia, Punjabi, Tamil and Telugu. Meitei uses Meetei Mayek and Punjabi uses Gurmukhi. The browser loads the selected catalog on demand and caches it for the session. No runtime translation API is needed.

Each page header includes the shared language picker. Pages without headers use a fixed corner picker. The tutorial dialog renders a second selector because native modal dialogs make the rest of the document inert. Both use the same React context. The preference is stored locally under `samarth.language` and falls back to English when unavailable. Switching languages does not remount the page or open a new audio session.

## Adding another language

1. Copy `frontend/src/i18n/bn.json` to a new file named for the language code. Keep the English keys, internal option codes and placeholders such as `{brand}` unchanged. Replace the values with the new translations.
2. Register the code, native display name and Noto Sans font suffix in `frontend/src/i18n/Language.jsx`. The filename must match the code. Vite discovers these JSON files automatically.
3. Update the picker count and script checks in `tests/browser.mjs`. Check text shaping, line breaks and control widths on phones and desktop.
4. From `frontend`, run `npm.cmd test`, `npm.cmd run build` and `npm.cmd run test:browser`. Review the copy with a native speaker.

## Writing new UI

Read `t` from `useLanguage()` in the component. Use English as the source text and add matching entries in each catalog. Translate when rendering, including labels in lists, to keep existing views responsive to language changes. Give options explicit values so translations never change persisted data. Use whole messages and named placeholders where word order varies.

Keep free text, names, contact details, provider data and transcripts intact. Typed prompts request the selected language for all non-English locales. Spoken replies follow the user's speech. Generated output, embedded video and third-party sign-in pages remain under their providers' control.
