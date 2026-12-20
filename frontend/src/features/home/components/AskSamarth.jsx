import { useLanguage } from "@/i18n/Language";
import SamarthMicrophone from "@/components/common/SamarthMicrophone";
import { Link } from "react-router-dom";
import LiveTalk from "@/features/assistant/components/LiveTalk";
import VoiceTools from "@/features/assistant/components/VoiceTools";
import OrbSignal from "@/features/assistant/components/OrbSignal";

const bars = [
  4, 9, 16, 7, 21, 34, 18, 11, 25, 39, 22, 14, 31, 20, 10, 19, 9, 4,
];

export default function AskSamarth({ voice }) {
  const { t } = useLanguage();
  const Control = voice ? "button" : Link;
  const action = voice
    ? { type: "button", onClick: voice.toggle, "aria-pressed": voice.listening }
    : { to: "/dashboard" };
  return (
    <div className="ask-float" data-phase={voice?.phase ?? "ready"}>
      <span className="orb-rings" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <Control
        className="ask-emblem"
        {...action}
        aria-label={t(
          voice?.replying
            ? "Interrupt and speak"
            : voice?.live
              ? "End live talk"
              : voice?.listening
                ? "Stop"
                : "Ask Samarth — open the voice assistant",
        )}
      >
        <OrbSignal voice={voice} />
        <SamarthMicrophone />
        <span aria-live="polite">
          {t(voice && voice.status !== "Ready" ? voice.status : "Ask Samarth")}
        </span>
        <span className="ask-wave" aria-hidden="true">
          {bars.map((height, i) => (
            <i
              key={i}
              style={{
                height: height * 2.5 + "%",
                animationDelay: -i * 0.18 + "s",
              }}
            />
          ))}
        </span>
      </Control>
      <LiveTalk voice={voice} />
      {voice?.active && <VoiceTools voice={voice} />}
    </div>
  );
}
