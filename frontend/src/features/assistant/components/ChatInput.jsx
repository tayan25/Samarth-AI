import { useLanguage } from "@/i18n/Language";
import SamarthMicrophone from "@/components/common/SamarthMicrophone";
import Icon from "@/features/home/components/LandingIcons";
export default function ChatInput({ chat }) {
  const { t } = useLanguage();
  const { listening, toggle, input, submit } = chat;
  return (
    <div className="input-area">
      <button
        className={listening ? "voice-button listening" : "voice-button"}
        id="voiceButton"
        title={t(
          chat.replying
            ? "Interrupt and speak"
            : listening
              ? "Stop"
              : "Speak to Samarth",
        )}
        aria-label={t(
          chat.replying
            ? "Interrupt and speak"
            : listening
              ? "Stop"
              : "Speak to Samarth",
        )}
        aria-pressed={listening}
        onClick={toggle}
      >
        {listening ? (
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <rect
              x="4"
              y="4"
              width="12"
              height="12"
              rx="2"
              fill="currentColor"
            />
          </svg>
        ) : (
          <SamarthMicrophone />
        )}
      </button>
      <input
        ref={input}
        type="text"
        id="messageInput"
        className="message-input"
        placeholder={t(listening ? "Listening..." : "Type a message...")}
        autoComplete="off"
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            submit();
          }
        }}
      />
      <button
        className="send-button"
        id="sendButton"
        title={t("Send message")}
        aria-label={t("Send message")}
        onClick={submit}
      >
        <Icon name="arrow" />
      </button>
    </div>
  );
}
