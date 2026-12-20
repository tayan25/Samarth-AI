import { useLanguage } from "@/i18n/Language";
import { Link } from "react-router-dom";

export default function SupportOptions() {
  const { t } = useLanguage();
  return (
    <div className="support-grid">
      <article className="support-card">
        <div className="support-icon"> 📞 </div>
        <h2> {t("Call Support")} </h2>
        <p>
          {t(
            "Need personal help? Call our support team directly for assistance with your business, loans, or government schemes.",
          )}
        </p>
        <a href="tel:033 4805 4060" className="support-btn">
          {t("Call Support →")}
        </a>
        <div className="call-note">
          <strong>{t("Support number:")}</strong>
          <br /> 033 4805 4060 <br />
          <br />{" "}
          {t(
            "On a mobile phone, tapping the button will open your phone dialer with the support number ready to call.",
          )}
        </div>
      </article>
      <article className="support-card">
        <div className="support-icon"> 🎙️ </div>
        <h2> {t("Talk to Samarth")} </h2>
        <p>
          {t(
            "Speak directly with Samarth using your voice and get instant guidance about your business questions.",
          )}
        </p>
        <Link to="/dashboard" className="support-btn">
          {t("Talk to Samarth →")}
        </Link>
      </article>
    </div>
  );
}
