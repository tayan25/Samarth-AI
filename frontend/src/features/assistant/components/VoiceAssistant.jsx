import { useLanguage } from "@/i18n/Language";
import SamarthMicrophone from "@/components/common/SamarthMicrophone";

import LiveTalk from "./LiveTalk";
import OrbSignal from "./OrbSignal";

export default function VoiceAssistant({
  active,
  listening,
  toggle,
  voice,
  onStart,
}) {
  const { t } = useLanguage();
  return (
    <div
      className={"voice-stage" + (active ? " voice-active" : "")}
      id="voiceStage"
    >
      <div className="hero-voice-control">
        <div className="orb-wrapper">
          <button
            className={listening ? "orb-btn listening" : "orb-btn"}
            id="orbBtn"
            data-phase={voice.phase}
            aria-label={t(
              voice.replying
                ? "Interrupt and speak"
                : voice.live
                  ? "End live talk"
                  : listening
                    ? "Stop"
                    : "Talk to Samarth",
            )}
            aria-pressed={listening}
            onClick={toggle}
          >
            <span className="orb-rings" aria-hidden="true">
              <i></i>
              <i></i>
              <i></i>
            </span>
            <span className="orb-core">
              <OrbSignal voice={voice} />
              <SamarthMicrophone />
              <span className="orb-title">
                {t(listening ? "Listening..." : "Ask Samarth")}
              </span>
              <span className="orb-subtitle">
                {t(listening ? "Speak now" : "Your voice-first AI companion")}
              </span>
            </span>
          </button>
          <div className="voice-orb-text">
            <p id="orbLabel">
              {t(
                voice.phase !== "ready"
                  ? voice.status
                  : listening
                    ? "Listening…"
                    : "Tap to Speak",
              )}
            </p>
            <span>
              {t(
                voice.phase !== "ready"
                  ? voice.footer
                  : listening
                    ? "Speak now. I'll respond when you pause."
                    : "Speak — Samarth is ready to listen",
              )}
            </span>
            <LiveTalk voice={voice} onStart={onStart} />
          </div>
        </div>
      </div>
    </div>
  );
}
