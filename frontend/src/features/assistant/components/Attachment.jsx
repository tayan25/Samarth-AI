import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/i18n/Language";
import { usePreferences } from "@/access/Preferences";
import { prepareFile } from "../services/attachment";

export default function Attachment({ voice, compact = false }) {
  const { t } = useLanguage();
  const { lite } = usePreferences();
  const modal = useRef(null);
  const picker = useRef(null);
  const current = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  useEffect(() => () => current.current?.abort(), []);

  function clear() {
    current.current?.abort();
    picker.current.value = "";
    setBusy(false);
    setFile(null);
    setError("");
  }
  async function choose(event) {
    const selected = event.target.files[0];
    clear();
    if (!selected) return;
    const job = new AbortController();
    current.current = job;
    setBusy(true);
    try {
      const content = await prepareFile(selected, lite);
      if (!job.signal.aborted) setFile({ content, name: selected.name });
    } catch {
      if (!job.signal.aborted) setError("Check file type and size.");
    } finally {
      if (!job.signal.aborted) setBusy(false);
    }
  }
  async function submit(event) {
    event.preventDefault();
    if (!file || busy || voice.offline) return;
    const job = new AbortController();
    current.current = job;
    setBusy(true);
    setError("");
    try {
      const success = await voice.analyze({
        ...file.content, question: question.trim(), consent: true,
      }, job.signal);
      if (!success) throw Error();
      modal.current?.close();
    } catch {
      if (!job.signal.aborted) setError("Sorry, I couldn't process that request.");
    } finally {
      if (!job.signal.aborted) setBusy(false);
    }
  }
  return (
    <>
      <button type="button" className="attach-trigger" aria-haspopup="dialog"
        aria-label={t("Attach file")} title={t("Attach file")}
        onClick={() => {
          voice.cancel();
          modal.current.showModal();
        }}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M20 11 11 20a6 6 0 0 1-8-8l10-10a4 4 0 0 1 6 6L9 18a2 2 0 0 1-3-3l9-9"/>
        </svg>
        {!compact && t("Attach file")}
      </button>
      <dialog ref={modal} className="voice-editor file-editor" aria-label={t("Analyze file")}
        onKeyDown={e => e.stopPropagation()}
        onClose={() => { clear(); setQuestion(""); }}>
        <form onSubmit={submit}>
          <h3>{t("Analyze file")}</h3>
          <label>
            JPG, PNG, WebP (≤12 MB) · PDF (≤4 MB)
            <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp,application/pdf"
              disabled={busy} onChange={choose} />
          </label>
          {file && <>
            {file.content.mime === "image/jpeg" &&
              <img src={"data:image/jpeg;base64," + file.content.data} alt={file.name} />}
            <div className="file-name">{file.name}</div>
            <button type="button" disabled={busy} onClick={clear}>{t("Remove")}</button>
          </>}
          <label>{t("Question (optional)")}
            <textarea rows={2} dir="auto" maxLength={3800} value={question} disabled={busy}
              onChange={e => setQuestion(e.target.value)} />
          </label>
          <p>{t("Send file to Gemini. Avoid private details.")}</p>
          {busy && <p role="status">{t("Processing…")}</p>}
          {error && <p role="alert">{t(error)}</p>}
          {voice.offline && <p role="status">{t(voice.footer)}</p>}
          <button type="button" onClick={() => modal.current.close()}>{t("Close editor")}</button>
          <button type="submit" disabled={!file || busy || voice.offline}>{t("Send")}</button>
        </form>
      </dialog>
    </>
  );
}
