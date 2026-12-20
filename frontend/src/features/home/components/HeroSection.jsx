import {Photo} from "@/access/Preferences";
import { useLanguage } from "@/i18n/Language";
import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import "./ChatDrawer.css";
import paddyField from "@/assets/images/rural/kerala-paddy.jpg";
import VoiceAssistant from "@/features/assistant/components/VoiceAssistant";
import ChatHistory from "@/features/assistant/components/ChatHistory";
import VoiceTools from "@/features/assistant/components/VoiceTools";
export default function HeroSection({ voice, children, pastOrb }) {
  const { t } = useLanguage();
  // Opening the dock must not expand the hero above the reader on mobile.
  const route = useLocation();
  const [openKey, setOpenKey] = useState(null);
  const expanded = !pastOrb && openKey === route.key;
  if (pastOrb && openKey !== null) setOpenKey(null);
  function setExpanded(open) {
    setOpenKey(open ? route.key : null);
  }
  const handle = useRef(null);
  const { listening, messages, status, footer, tone } = voice;
  const active = expanded;
  function ask(question) {
    voice.setDraft(current => current || question);
    setExpanded(true);
    requestAnimationFrame(() => {
      document.querySelector("#voiceConversation .chat-compose > form textarea")?.focus({preventScroll:true});
    });
  }
  function toggle() {
    setExpanded(true);
    voice.toggle();
  }
  return (
    <>
    <section className="hero" id="home">
      <Photo
        className="dashboard-farm"
        loading="eager"
        sizes="(max-width: 900px) 100vw, 54vw"
        src={paddyField}
        alt=""
        fetchPriority="high"
      />
      <div className={"wrap hero-inner" + (active ? " voice-active" : "")}>
        <div className="hero-copy">
          {children(ask)}
          <VoiceAssistant
            voice={voice}
            onStart={() => setExpanded(true)}
            active={active}
            listening={listening}
            toggle={toggle}
          />
        </div>
        <div className="hero-side" />
      </div>
    </section>
    <div className="dashboard-chat" onKeyDown={(event) => {
      if (event.key === "Escape" && expanded) {
        setExpanded(false);
        handle.current.focus();
      }
    }}>
          {!pastOrb && <button type="button" ref={handle} className="chat-handle"
            aria-controls="voiceConversation" aria-expanded={expanded}
            aria-label={t("Talk with Samarth")} title={t("Talk with Samarth")}
            onClick={() => setExpanded(!expanded)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m15 5-7 7 7 7" />
            </svg>
          </button>}
          <div
            className={"voice-conversation" + (active ? " active" : "")}
            id="voiceConversation"
            inert={!active}
          >
            <div className="conversation-header">
              <div>
                <span className="conversation-label">
                  {" "}
                  {t("LIVE CONVERSATION")}{" "}
                </span>
                <h3> {t("Talk with Samarth")} </h3>
              </div>
              <span
                className={
                  tone ? "conversation-status " + tone : "conversation-status"
                }
                id="conversationStatus"
              >
                {t(status)}
              </span>
            </div>
            <ChatHistory dashboard messages={messages}>
              {!messages.length && (
                <div
                  className="conversation-placeholder"
                  id="conversationPlaceholder"
                >
                  <p>
                    {" "}
                    {t("Try saying “Open weather”")}{ " " }
                  </p>
                </div>
              )}
            </ChatHistory>
            <VoiceTools voice={voice} attachments inline />
            <div className="conversation-footer">
              <span className="conversation-live-dot"></span>
              <span id="conversationFooterText">{t(footer)}</span>
              <div className="voice-wave">
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
              </div>
            </div>
          </div>
    </div>
    </>
  );
}
