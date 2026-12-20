import { LanguagePicker, useLanguage } from "@/i18n/Language";
import Brand from "@/components/common/Brand";
import { Link } from "react-router-dom";

export default function ChatLayout({ back, config, children }) {
  const { t } = useLanguage();
  return (
    <div className="chat-page">
      <header className="chat-header">
        <div className="header-left">
          <Link className="back-button" id="backButton" to={back}>
            {t("← Back")}
          </Link>
          <div className="chat-title">
            <div className="chat-title-main" id="chatTitle">
              {t(config.title)}
            </div>
            <div className="chat-title-sub" id="chatSubtitle">
              {t(config.subtitle)}
            </div>
          </div>
        </div>
        <div className="brand">
          <Brand />
        </div>
        <LanguagePicker />
      </header>
      {children}
    </div>
  );
}
