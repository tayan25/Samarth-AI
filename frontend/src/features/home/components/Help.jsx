import { useLanguage } from "@/i18n/Language";
export default function Help() {
  const { t } = useLanguage();
  return (
    <section className="help" id="help">
      <div className="wrap help-inner">
        <div>
          <p className="eyebrow">{t("Help")}</p>
          <h2 className="section-title">{t("Common questions")}</h2>
          <p className="section-sub">
            {t(
              "Still unsure? Just ask Samarth directly by voice — that's what it's for.",
            )}
          </p>
        </div>
        <div className="faq-list">
          <details className="faq-item" open>
            <summary>{t("Do I need a smartphone or the internet?")}</summary>
            <p>
              {t(
                "No. Samarth AI works on any basic phone through a normal voice call. A smartphone gives you extra features, but it isn't required.",
              )}
            </p>
          </details>
          <details className="faq-item">
            <summary>{t("Is Samarth AI free to use?")}</summary>
            <p>
              {t(
                "Yes, all core services — asking questions, checking schemes, and checking local weather — are free for farmers and rural entrepreneurs.",
              )}
            </p>
          </details>
          <details className="faq-item">
            <summary>{t("What languages does it understand?")}</summary>
            <p>
              {t(
                "The website is available in English and 12 Indian languages. Choose your language from the top right menu.",
              )}
            </p>
          </details>
          <details className="faq-item">
            <summary>
              {t("Can Samarth actually submit forms and applications?")}
            </summary>
            <p>
              {t(
                "Confirm requirements on the official portal. Samarth cannot submit or verify applications.",
              )}
            </p>
          </details>
          <details className="faq-item">
            <summary>{t("What if I'd rather talk to a person?")}</summary>
            <p>
              {t(
                "You can ask Samarth to connect you to a local volunteer or your nearest Common Service Centre at any point in the call.",
              )}
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}
