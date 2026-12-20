import { useLanguage } from "@/i18n/Language";
export default function PremiumPlans() {
  const { t } = useLanguage();
  return (
    <section className="premium-plans">
      <div className="premium-card">
        <div className="plan-label"> {t("Free Access")} </div>
        <h2>{t("Samarth Free")}</h2>
        <p className="plan-description">
          {t(
            "Essential AI assistance for everyday questions, information and guidance.",
          )}
        </p>
        <ul className="plan-list">
          <li>
            <span className="check">✓</span>
            <span>{t("Voice AI assistance")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Basic business guidance")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Basic government scheme information")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Basic agricultural information")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Limited AI usage")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Basic weather information")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("General recommendations")}</span>
          </li>
        </ul>
      </div>
      <div className="premium-card premium">
        <div className="premium-ribbon"> {t("COMING SOON")} </div>
        <div className="plan-label"> {t("Advanced Access")} </div>
        <h2>{t("Samarth Premium")}</h2>
        <div className="premium-price">
          <span className="price-amount">₹99</span>
          <span className="price-period">{t("/ month")}</span>
          <span className="price-label">{t("Indicative pricing")}</span>
        </div>
        <p className="plan-description">
          {t(
            "Advanced intelligence for users who want personalized planning and deeper insights.",
          )}
        </p>
        <ul className="plan-list">
          <li>
            <span className="check">✓</span>
            <span>{t("Everything in Free")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Advanced business analysis")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Personalized scheme matching")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Advanced agricultural and business planning")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Higher AI usage")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Advanced weather planning services")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Personalized recommendations")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Financial planning assistance")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Business growth insights")}</span>
          </li>
          <li>
            <span className="check">✓</span>
            <span>{t("Priority assistance")}</span>
          </li>
        </ul>
        <div className="premium-cta">
          <button className="premium-button" disabled>
            {t("Premium — Coming Soon")}
          </button>
          <p className="premium-cta-note">
            {t("Premium services will be available in a future release.")}
          </p>
        </div>
      </div>
    </section>
  );
}
