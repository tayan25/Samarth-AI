import Sources from "./Sources";
import { useLanguage } from "@/i18n/Language";
import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import MobileTools, {
  tap,
  useMobile,
} from "@/components/navigation/MobileTools";
import SamarthMicrophone from "@/components/common/SamarthMicrophone";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useVoice } from "../hooks/useVoice";
import "./FloatingAsk.css";
import LiveTalk from "./LiveTalk";
import VoiceTools from "./VoiceTools";
import { useFieldLabel } from "../services/fieldContext";
import OrbSignal from "./OrbSignal";

export default function FloatingAsk({ voice, path, onPassOrb }) {
  const user = useAuth();
  if (voice) return <Control voice={voice} path={path} onPassOrb={onPassOrb} />;
  if (!user) return <Control path={path} />;
  return <PageAssistant path={path} />;
}

function PageAssistant({ path }) {
  const voice = useVoice();
  return <Control voice={voice} path={path} />;
}

function Control({ voice, path, onPassOrb }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const route = useLocation();
  const [openKey, setOpenKey] = useState(null);
  const [typing, setTyping] = useState(false);
  const open = openKey !== null && (openKey === route.key || !route.state?.voiceNavigation);
  function setOpen(value) {
    setOpenKey(value ? route.key : null);
  }
  const log = useRef(null);
  const button = useRef(null);
  const modal = useRef(null);
  const mobile =
    useMobile() && !!voice && path !== "/" && path !== "/profile-setup";
  const fieldLabel = useFieldLabel();
  const fullscreen = mobile && open;
  const { listening, messages, toggle, footer } = voice || {};

  useLayoutEffect(() => {
    const orb = document.querySelector("#orbBtn, .ask-emblem");
    const header = document.querySelector(".site-header, .landing-header");
    function update() {
      if (onPassOrb && orb) {
        const past = orb.getBoundingClientRect().bottom <= (header?.getBoundingClientRect().bottom || 0);
        setVisible(past);
        onPassOrb(past);
        return;
      }
      const controls = document.querySelectorAll(
        ".ask-float .live-talk,.ask-float .voice-tools,.voice-stage .live-talk,.voice-conversation.active",
      );
      const bottom = Math.max(
        orb?.getBoundingClientRect().bottom ?? 0,
        ...Array.from(controls, (node) => node.getBoundingClientRect().bottom),
      );
      setVisible(
        !orb || bottom <= (header?.getBoundingClientRect().bottom || 0),
      );
    }
    update();
    if (!orb) return;
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    observer.observe(orb);
    if (header) observer.observe(header);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [onPassOrb]);

  useLayoutEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, open, visible]);

  useLayoutEffect(() => {
    const dialog = modal.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [fullscreen]);

  if (!visible && !mobile) return null;
  function activate() {
    if (!voice) return navigate("/login");
    setTyping(false);
    setOpen(true);
    toggle();
    if (mobile) tap();
  }
  function dismiss() {
    voice.cancel();
    setTyping(false);
    setOpen(false);
    requestAnimationFrame(() => button.current?.focus({ preventScroll: true }));
  }
  const Shell = fullscreen ? "dialog" : "div";
  const bar = mobile && !fullscreen;
  const shown = open || (!mobile && !!voice?.live);
  const arrow = voice && (
    <button type="button" className="dock-chevron"
      aria-expanded={shown}
      aria-label={t(shown ? "Close voice assistant" : "Voice conversation")}
      title={t(shown ? "Close voice assistant" : "Voice conversation")}
      onClick={() => {
        if (shown) return dismiss();
        setTyping(true);
        setOpen(true);
      }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m6 15 6-6 6 6" />
      </svg>
    </button>
  );
  return (
    <aside
      className="samarth-dock"
      data-mobile={mobile}
      data-chat={path === "/business-chat"}
      aria-label={t("Samarth voice assistant")}
      onKeyDown={(e) => {
        if (
          !fullscreen &&
          (open || (!mobile && voice?.live)) &&
          e.key === "Escape"
        )
          dismiss();
      }}
    >
      <Shell
        {...(fullscreen
          ? {
              ref: modal,
              className: "mobile-session",
              "aria-label": t("Ask Samarth"),
              onCancel: (e) => {
                if (e.target !== e.currentTarget) return;
                e.preventDefault();
                dismiss();
              },
            }
          : { className: "dock-content" })}
      >
        {shown && (
          <div className="samarth-panel">
            {fullscreen ? arrow : <button
              type="button"
              aria-label={t("Close voice assistant")}
              onClick={dismiss}
            >
              ×
            </button>}
            <strong>{t("Ask Samarth")}
              {fieldLabel && <small className="field-topic" aria-live="polite">{fieldLabel}</small>}
            </strong>
            <div ref={log} role="log" aria-label={t("Voice conversation")}>
              {fullscreen && !typing && !messages.length && (
                <div className="mobile-listener" aria-hidden="true">
                  <div>
                    <OrbSignal voice={voice} />
                    <SamarthMicrophone />
                  </div>
                  <strong>{t(voice.status)}</strong>
                </div>
              )}
              {messages.map((m) => (
                <div key={m.key} className="dock-bubble" data-speaker={m.role}>
                  <b>{t(m.role === "user" ? "You" : "Samarth")}</b>
                  <span>{m.system ? t(m.text) : m.text}</span>
                  <Sources evidence={m.evidence} />
                </div>
              ))}
            </div>
            <div role="status">{t(footer)}</div>
            <VoiceTools voice={voice} attachments inline />
          </div>
        )}
        {bar && arrow}
        <div
          className="samarth-actions"
          role={bar ? "navigation" : undefined}
          aria-label={bar ? t("Quick navigation") : undefined}
        >
          {bar && <MobileTools path={path} />}
          {!bar && <LiveTalk voice={voice} onStart={() => setOpen(true)} />}
          {!mobile && arrow}
          <button
            type="button"
            className="samarth-trigger"
            ref={button}
            aria-label={
              mobile
                ? t(
                    voice.replying
                      ? "Interrupt and speak"
                      : voice.live
                        ? "End live talk"
                        : listening
                          ? "Stop"
                          : "Ask Samarth",
                  )
                : undefined
            }
            onClick={activate}
            aria-pressed={listening}
            aria-expanded={open || !!voice?.live}
          >
            <OrbSignal voice={voice} />
            <SamarthMicrophone />
            <span>
              {t(
                voice?.replying
                  ? "Interrupt and speak"
                  : voice?.live
                    ? "End live talk"
                    : listening
                      ? "Stop"
                      : "Ask Samarth",
              )}
            </span>
          </button>
          {bar && (
            <>
              <LiveTalk
                voice={voice}
                onStart={() => {
                  setOpen(true);
                  tap();
                }}
              />
              <Link
                to="/profile"
                aria-current={path === "/profile" ? "page" : undefined}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="7" r="4" />
                  <path d="M4 21v-2a8 6 0 0 1 16 0v2" />
                </svg>
                {t("My Profile")}
              </Link>
            </>
          )}
        </div>
      </Shell>
    </aside>
  );
}
