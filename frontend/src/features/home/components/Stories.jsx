import { useLanguage } from "@/i18n/Language";
export default function Stories() {
  const { t } = useLanguage();
  return (
    <section className="stories" id="stories">
      <div className="wrap">
        <p className="eyebrow center">{t("Stories")}</p>
        <h2 className="section-title center">
          {t("How can {brand} help you?").replace("{brand}", "Samarth AI")}
        </h2>
        <div className="stories-grid">
          <figure className="story-card">
            <svg className="quote-mark" viewBox="0 0 24 24" fill="none">
              <path
                d="M7 8a3 3 0 0 0-3 3v2a3 3 0 0 0 3 3h1v3H5v-2H4a5 5 0 0 1-1-9.9V6a4.9 4.9 0 0 1 4 2Zm9 0a3 3 0 0 0-3 3v2a3 3 0 0 0 3 3h1v3h-3v-2h-1a5 5 0 0 1-1-9.9V6a4.9 4.9 0 0 1 4 2Z"
                fill="currentColor"
              />
            </svg>
            <blockquote>{t("Need a new irrigation pump? Ask Samarth which schemes could help cover the cost.")}</blockquote>
            <figcaption><strong>{t("Government schemes")}</strong></figcaption>
          </figure>
          <figure className="story-card">
            <svg className="quote-mark" viewBox="0 0 24 24" fill="none">
              <path
                d="M7 8a3 3 0 0 0-3 3v2a3 3 0 0 0 3 3h1v3H5v-2H4a5 5 0 0 1-1-9.9V6a4.9 4.9 0 0 1 4 2Zm9 0a3 3 0 0 0-3 3v2a3 3 0 0 0 3 3h1v3h-3v-2h-1a5 5 0 0 1-1-9.9V6a4.9 4.9 0 0 1 4 2Z"
                fill="currentColor"
              />
            </svg>
            <blockquote>{t("Planning to buy farm equipment? Samarth can help you compare loans and prepare your documents.")}</blockquote>
            <figcaption><strong>{t("Farm loans")}</strong></figcaption>
          </figure>
          <figure className="story-card">
            <svg className="quote-mark" viewBox="0 0 24 24" fill="none">
              <path
                d="M7 8a3 3 0 0 0-3 3v2a3 3 0 0 0 3 3h1v3H5v-2H4a5 5 0 0 1-1-9.9V6a4.9 4.9 0 0 1 4 2Zm9 0a3 3 0 0 0-3 3v2a3 3 0 0 0 3 3h1v3h-3v-2h-1a5 5 0 0 1-1-9.9V6a4.9 4.9 0 0 1 4 2Z"
                fill="currentColor"
              />
            </svg>
            <blockquote>{t("Before you head to the field, ask Samarth when rain is likely in your village.")}</blockquote>
            <figcaption><strong>{t("Local weather")}</strong></figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
