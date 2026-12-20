import { useLanguage } from "@/i18n/Language";
export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <div className="footer-brand">
          <span className="brand-name">
            {t("Samarth")} <em>{t("AI")}</em>
          </span>
          <p>
            {t("Voice-first help for India's farmers and rural entrepreneurs.")}
          </p>
        </div>
        <div className="footer-cols">
          <div>
            <h5>{t("Explore")}</h5>
            <a href="#about">{t("About")}</a>
            <a href="#how-it-works">{t("How it Works")}</a>
            <a href="#services">{t("Services")}</a>
            <a href="#stories">{t("Stories")}</a>
          </div>
          <div>
            <h5>{t("Support")}</h5>
            <a href="#help">{t("Help")}</a>
            <a href="#contact">{t("Contact Us")}</a>
            <a href="#farmer-benefits">{t("Samarth for Farmers")}</a>
          </div>
          <div>
            <h5>{t("Helpline")}</h5>
            <a href="tel:18001234567">1800-123-4567</a>
            <a href="mailto:namaste@samarth.ai">namaste@samarth.ai</a>
          </div>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <span>{t("© 2026 Samarth AI. Built for rural India.")}</span>
        <span>{t("Every voice matters.")}</span>
      </div>
    </footer>
  );
}
