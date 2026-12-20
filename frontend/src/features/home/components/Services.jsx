import { useLanguage } from "@/i18n/Language";
export default function Services() {
  const { t } = useLanguage();
  return (
    <section className="services" id="services">
      <div className="wrap">
        <p className="eyebrow center">{t("Services")}</p>
        <h2 className="section-title center">
          {t("Everything runs through one voice")}
        </h2>
        <div className="services-grid">
          <div className="service-item">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Z"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M19 11a7 7 0 0 1-14 0M12 18v3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <h4>{t("Voice Help in Your Language")}</h4>
            <p>
              {t(
                "Speak naturally in 12 languages — Samarth replies the same way.",
              )}
            </p>
          </div>
          <div className="service-item">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3l8 3.5v5c0 5-3.4 8.7-8 9.5-4.6-.8-8-4.5-8-9.5v-5L12 3Z"
                stroke="currentColor"
                strokeWidth="1.5"
              />
            </svg>
            <h4>{t("Government Scheme Navigator")}</h4>
            <p>
              {t(
                "Find relevant schemes and check who can apply and how.",
              )}
            </p>
          </div>
          <div className="service-item">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M4 8h16M4 8v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V8M4 8l3-4h10l3 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
            <h4>{t("Business Loan Matching")}</h4>
            <p>
              {t(
                "Compare financing options and learn what documents you may need.",
              )}
            </p>
          </div>
          <div className="service-item">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M3 12h18M3 6h18M3 18h12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <h4>{t("Business Planning")}</h4>
            <p>
              {t(
                "Estimate startup costs and plan the first steps for a small rural business.",
              )}
            </p>
          </div>
          <div className="service-item">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M7 17.5A4.5 4.5 0 0 1 8 8.6a5.5 5.5 0 0 1 10.6 1.8A4 4 0 0 1 18 18H7.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <h4>{t("Crop & Weather Advisory")}</h4>
            <p>
              {t(
                "Local forecasts and simple guidance on sowing, spraying and harvest timing.",
              )}
            </p>
          </div>
          <div className="service-item">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <circle
                cx="12"
                cy="7"
                r="4"
                stroke="currentColor"
                strokeWidth="1.5"
              ></circle>
            </svg>
            <h4>{t("Community Support")}</h4>
            <p>
              {t(
                "Connect with a local Samarth volunteer whenever you'd rather speak to a person.",
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
