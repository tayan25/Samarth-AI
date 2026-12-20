import Sources from "./Sources";
import { useLanguage } from "@/i18n/Language";
export default function MessageBubble({
  dashboard,
  message: { role, text, system, evidence },
}) {
  const { t } = useLanguage();
  const user = role === "user";
  const css = dashboard
    ? "conversation-message " + (user ? "user-message" : "assistant-message")
    : "message " + role;
  return (
    <div className={css}>
      <div className="message-label">{t(user ? "You" : "Samarth")}</div>
      <div className={dashboard ? "message-text" : "bubble"}>
        {system ? t(text) : text}
        <Sources evidence={evidence} />
      </div>
    </div>
  );
}
