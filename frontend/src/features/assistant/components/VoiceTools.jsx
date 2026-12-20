import { useRef, useState } from "react";
import { useLanguage } from "@/i18n/Language";
import "./VoiceTools.css";
import Attachment from "./Attachment";
import MemoryEditor from "@/features/profile/components/MemoryEditor";

export default function VoiceTools({ voice, attachments = false, inline = false }) {
  const { t } = useLanguage();
  const editor = useRef(null);
  const input = useRef(null);
  const [sending, setSending] = useState(false);
  const [review, setReview] = useState(null);
  const [saved, setSaved] = useState(false);
  const { replying, lastQuestion, draft, setDraft } = voice;
  function edit() {
    if (voice.live || voice.listening || voice.replying) voice.cancel();
    if (!draft) setDraft(lastQuestion);
    if (inline) return input.current.focus();
    editor.current.showModal();
    editor.current.querySelector("textarea").focus();
  }
  async function submit(e) {
    e.preventDefault();
    if (!draft.trim() || sending || voice.offline) return;
    setSending(true);
    try {
      if (await voice.send(draft.trim())) {
        setDraft("");
        editor.current?.close();
      }
    } finally {
      setSending(false);
    }
  }
  return (
    <div className="voice-tools">
      {voice.candidate && <>
        <button type="button" aria-haspopup="dialog" onClick={()=>{
          voice.cancel();
          setSaved(false);
          setReview(voice.candidate);
        }}>{t("Remember this?")}</button>
        <button type="button" onClick={voice.discardNote}>{t("Dismiss")}</button>
        {review === voice.candidate && <MemoryEditor row={review} close={ok=>{
          setReview(null);
          setSaved(ok);
          voice.discardNote();
        }}/>}
      </>}
      {saved && !voice.candidate && <button type="button" onClick={()=>setSaved(false)}>{t("Saved ✓")}</button>}
      {replying && (
        <>
          <button type="button" onClick={voice.interrupt}>
            {t("Interrupt and speak")}
          </button>
          <button type="button" onClick={voice.cancel}>
            {t("Stop reply")}
          </button>
        </>
      )}
      {(!inline || (lastQuestion && !draft)) && <button type="button" className="voice-edit" onClick={edit}>
        {t(lastQuestion ? "Edit question" : "Type instead")}
      </button>}
      {!inline && attachments && voice.analyze && <Attachment voice={voice} />}
      {voice.reviewPlan && (
        <button type="button" aria-haspopup="dialog" onClick={voice.reviewPlan}>
          {t("Farm actions")}
        </button>
      )}
      <button
        type="button"
        aria-pressed={voice.longer}
        title={t("Allow extra time between words")}
        onClick={() => voice.setLonger(!voice.longer)}
      >
        {t("Longer pauses")}
      </button>
      {inline ? (
        <div className="chat-compose">
          {attachments && voice.analyze && <Attachment voice={voice} compact />}
          <form onSubmit={submit}>
            <textarea
              ref={input}
              rows={1}
              maxLength={3800}
              dir="auto"
              enterKeyHint="send"
              placeholder={t("Type a message...")}
              aria-label={t("Type a message...")}
              value={draft}
              readOnly={sending}
              onFocus={() => {
                if (voice.live || voice.listening) voice.cancel();
              }}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Escape" || e.nativeEvent.isComposing) e.stopPropagation();
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) {
                  e.preventDefault();
                  e.currentTarget.form.requestSubmit();
                }
              }}
            />
            <button type="submit" aria-label={t("Send")} title={t("Send")}
              disabled={sending || !draft.trim() || voice.offline}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M2 3 23 12 2 21 4 13.5 16 12 4 10.5Z" />
              </svg>
            </button>
          </form>
        </div>
      ) : <dialog
        ref={editor}
        className="voice-editor"
        aria-label={t("Edit question")}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <form onSubmit={submit}>
          <label>
            {t("Edit question")}
            <textarea
              rows={4}
              maxLength={3800}
              dir="auto"
              value={draft}
              disabled={sending}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          {voice.offline && <p role="status">{t(voice.footer)}</p>}
          {draft && lastQuestion && draft !== lastQuestion && (
            <button
              type="button"
              disabled={sending}
              onClick={() => setDraft(lastQuestion)}
            >
              {t("Edit question")}
            </button>
          )}
          <button
            type="button"
            disabled={sending}
            onClick={() => editor.current.close()}
          >
            {t("Close editor")}
          </button>
          <button
            type="submit"
            disabled={sending || !draft.trim() || voice.offline}
          >
            {t("Send")}
          </button>
        </form>
      </dialog>}
    </div>
  );
}
