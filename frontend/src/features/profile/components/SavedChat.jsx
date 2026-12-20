import Sources from "@/features/assistant/components/Sources";
import { useEffect, useRef, useState } from "react";
import { useVoice } from "@/features/assistant/hooks/useVoice";
import LiveTalk from "@/features/assistant/components/LiveTalk";
import VoiceTools from "@/features/assistant/components/VoiceTools";
import { useLanguage } from "@/i18n/Language";

export default function SavedChat({ selection, onClose }) {
  const { t } = useLanguage();
  const voice = useVoice(null, selection);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const dialog = useRef(null);
  const log = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  useEffect(() => {
    if (voice.messages.length) log.current.scrollTop = log.current.scrollHeight;
  }, [voice.messages]);
  async function send(e) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      if (await voice.send(text.trim())) setText("");
    } finally {
      setSending(false);
    }
  }
  const blocked = sending || voice.live || !voice.canStartLive;
  return (
    <dialog
      className="saved-chat"
      ref={dialog}
      onCancel={onClose}
      aria-labelledby="saved-title"
    >
      <header>
        <h2 id="saved-title">
          {t(
            selection.fresh
              ? "Start a fresh chat"
              : "Continue this conversation",
          )}
        </h2>
        <button aria-label={t("Close chat")} onClick={onClose}>
          ×
        </button>
      </header>
      <div className="saved-scroll" ref={log}>
        <p>
          {t(
            selection.fresh
              ? "Fresh chat ignores farm details and saved facts. This chat will not be saved."
              : "Review the selected exchange below. Samarth receives it when you send a message or start speaking.",
          )}
        </p>
        {!selection.fresh && (
          <aside>
            <strong>{t("Your question")}</strong>
            <p>{Array.from(selection.question).slice(0, 1200).join("")}</p>
            <strong>{t("Saved answer")}</strong>
            <p>{Array.from(selection.answer).slice(0, 2000).join("")}</p>
          </aside>
        )}
        <div role="log">
          {voice.messages.map((m) => (
            <p key={m.key} dir="auto">
              {!m.system && (
                <strong>{t(m.role === "user" ? "You" : "Samarth")} · </strong>
              )}
              {m.system ? t(m.text) : m.text}
              <Sources evidence={m.evidence} />
            </p>
          ))}
        </div>
      </div>
      <form onSubmit={send}>
        <input
          maxLength={3800}
          aria-label={t("Type a message")}
          placeholder={t("Type a message")}
          value={text}
          disabled={sending}
          onChange={(e) => setText(e.target.value)}
        />
        <button disabled={blocked || !text.trim()}>{t("Send")}</button>
      </form>
      <div>
        <button disabled={blocked && !voice.listening} onClick={voice.toggle}>
          {t(voice.listening ? "Stop listening" : "Tap to speak")}
        </button>
        <LiveTalk voice={voice} />
      </div>
      <small role="status">{t(voice.footer)}</small>
      <VoiceTools voice={voice}/>
    </dialog>
  );
}
