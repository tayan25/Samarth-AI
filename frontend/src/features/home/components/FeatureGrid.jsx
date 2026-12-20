import { useLanguage } from "@/i18n/Language";
import { Link } from "react-router-dom";
import Icon from "./LandingIcons";
import "./FeatureGrid.css";

const actions = [
  ["start-business", "shop", "Start a New Business",
    "Talk through your idea, estimate costs and plan your first steps."],
  ["loan-support", "loan", "Get Loan Support",
    "Compare financing options and learn what documents you may need."],
  ["government-schemes", "schemes", "Government Schemes",
    "Find relevant schemes and check who can apply and how."],
  ["call-support", "support", "Call Support",
    "Get in touch with the support team when you need a conversation."],
];

export default function FeatureGrid() {
  const { t } = useLanguage();
  const [before, after] = t("How can {brand} help you?").split("{brand}");
  return (
    <section className="features" id="features" aria-labelledby="features-title">
      <div className="wrap">
        <p className="eyebrow">{t("What Samarth AI Can Do For You")}</p>
        <h2 className="section-title" id="features-title">
          {before}<em>{t("Samarth")}</em>{after}
        </h2>
        <div className="feature-grid">
          {actions.map(([path, icon, title, description]) => (
            <Link key={path} className="feature-card" to={`/${path}`}
              aria-labelledby={`card-${path}`}>
              <span className={`field-art field-${icon}`} aria-hidden="true">
                <Icon name={icon} />
                <svg viewBox="0 0 128 60" preserveAspectRatio="none" className="furrows">
                  <path d="M0 0Q48 3 128 58V60H0Z" fill="currentColor" opacity=".12"/>
                  <path d="M0 0Q48 3 128 58M0 11Q40 14 100 60M0 23Q32 26 73 60M0 36Q22 39 44 60M128 9Q79 10 18 60M128 22Q93 23 48 60M128 36Q109 36 80 60" fill="none" stroke="currentColor"/>
                </svg>
              </span>
              <div>
                <h3 id={`card-${path}`}>{t(title)}</h3>
                <p>{t(description)}</p>
              </div>
              <svg className="action-arrow" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 12h16m-7-7 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
