import { useLanguage } from "@/i18n/Language";
import "./LiveTalk.css";

export default function LiveTalk({ voice, onStart }) {
  const { t } = useLanguage();
  if (!voice) return null;
  return (
    <button
      type="button"
      className="live-talk"
      aria-pressed={voice.live}
      disabled={!voice.live && !voice.canStartLive}
      title={t(voice.live ? "End live talk" : "Keep talking after each reply")}
      onClick={() => {
        if (!voice.live) onStart?.();
        voice.toggleLive();
      }}
    >
      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
        {voice.live ? (
          <rect x="4" y="4" width="12" height="12" rx="2" fill="currentColor" />
        ) : (
          <path
            d="M2 8v4m4-8v12m4-14v16m4-13v10m4-7v4"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        )}
      </svg>
      {t(voice.live ? "End live talk" : "Live Talk")}
    </button>
  );
}
