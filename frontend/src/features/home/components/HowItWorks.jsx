import { useLanguage } from "@/i18n/Language";
export default function HowItWorks() {
  const { t } = useLanguage();
  return (
    <section className="how" id="how-it-works">
      <div className="wrap how-inner">
        <div className="how-copy">
          <p className="eyebrow">{t("How it Works")}</p>
          <h2 className="section-title">
            {t("Plan your next step")}
          </h2>
          <p className="section-sub">
            {t(
              "Samarth AI is built to be used the way you already talk — no app to learn, no forms to fill.",
            )}
          </p>
        </div>
        <ol className="how-steps">
          <li>
            <span className="step-num">01</span>
            <h3>{t("Speak your question")}</h3>
            <p>
              {t(
                "Call the Samarth number or tap the voice button. Ask anything — in Hindi, Bengali, or your local language.",
              )}
            </p>
          </li>
          <li>
            <span className="step-num">02</span>
            <h3>{t("Samarth understands your need")}</h3>
            <p>
              {t(
                "It figures out what you're really asking for — a loan, a scheme, a price, or advice — even if you don't know the right words.",
              )}
            </p>
          </li>
          <li>
            <span className="step-num">03</span>
            <h3>{t("Application checklist")}</h3>
            <p>
              {t(
                "Review the options, documents and steps that fit your situation.",
              )}
            </p>
          </li>
        </ol>
      </div>
    </section>
  );
}
