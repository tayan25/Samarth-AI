import { useLanguage } from "@/i18n/Language";
export default function RevenueModel() {
  const { t } = useLanguage();
  return (
    <section className="revenue-model">
      <article className="revenue-card featured">
        <div className="revenue-card-top">
          <div className="revenue-icon"> ⭐ </div>
          <div>
            <h2>{t("Premium Subscriptions")}</h2>
            <span className="revenue-type"> B2C </span>
          </div>
        </div>
        <p>
          {t(
            "Users who need deeper analysis, personalized planning and higher AI usage can access advanced capabilities through a future subscription plan.",
          )}
        </p>
        <div className="revenue-example">
          <strong>{t("Revenue opportunity")}</strong>{" "}
          {t(
            "Recurring subscription revenue from users who choose advanced Samarth capabilities.",
          )}
        </div>
      </article>
      <article className="revenue-card">
        <div className="revenue-card-top">
          <div className="revenue-icon"> 🤝 </div>
          <div>
            <h2>{t("Partnership Revenue")}</h2>
            <span className="revenue-type"> B2B & B2C </span>
          </div>
        </div>
        <p>
          {t(
            "Samarth can connect users with relevant agricultural, financial and service partners when appropriate.",
          )}
        </p>
        <div className="revenue-example">
          <strong>{t("Revenue opportunity")}</strong>{" "}
          {t(
            "Potential referral, lead-generation or distribution arrangements with eligible partners.",
          )}
        </div>
      </article>
      <article className="revenue-card">
        <div className="revenue-card-top">
          <div className="revenue-icon"> 🏛️ </div>
          <div>
            <h2>{t("Institutional Licensing")}</h2>
            <span className="revenue-type"> B2B </span>
          </div>
        </div>
        <p>
          {t(
            "Government departments, NGOs, FPOs and other organizations can deploy Samarth for their communities and programs.",
          )}
        </p>
        <div className="revenue-example">
          <strong>{t("Revenue opportunity")}</strong>{" "}
          {t(
            "Annual platform licensing, deployment and organization specific knowledge-base services.",
          )}
        </div>
      </article>
      <article className="revenue-card">
        <div className="revenue-card-top">
          <div className="revenue-icon"> 🏢 </div>
          <div>
            <h2>{t("Enterprise & API")}</h2>
            <span className="revenue-type"> {t("Enterprise")} </span>
          </div>
        </div>
        <p>
          {t(
            "Organizations can integrate Samarth's voice and AI capabilities into their own applications or service platforms.",
          )}
        </p>
        <div className="revenue-example">
          <strong>{t("Revenue opportunity")}</strong>{" "}
          {t(
            "API usage, enterprise plans, custom integrations and technical support.",
          )}
        </div>
      </article>
      <article className="revenue-card">
        <div className="revenue-card-top">
          <div className="revenue-icon"> 🛠️ </div>
          <div>
            <h2>{t("Implementation & Support")}</h2>
            <span className="revenue-type"> {t("Services")} </span>
          </div>
        </div>
        <p>
          {t(
            "Organizations adopting Samarth may require onboarding, customization, knowledge-base setup, training and ongoing technical support.",
          )}
        </p>
        <div className="revenue-example">
          <strong>{t("Revenue opportunity")}</strong>{" "}
          {t(
            "One-time implementation fees and recurring support or maintenance contracts.",
          )}
        </div>
      </article>
      <article className="revenue-card">
        <div className="revenue-card-top">
          <div className="revenue-icon"> 🌱 </div>
          <div>
            <h2>{t("Service Marketplace")}</h2>
            <span className="revenue-type"> {t("Future")} </span>
          </div>
        </div>
        <p>
          {t(
            "In the future, Samarth could help users discover trusted local services, products and business opportunities through a carefully governed marketplace.",
          )}
        </p>
        <div className="revenue-example">
          <strong>{t("Revenue opportunity")}</strong>{" "}
          {t(
            "Potential transaction, listing or qualified-lead fees, subject to appropriate safeguards and partnerships.",
          )}
        </div>
      </article>
    </section>
  );
}
