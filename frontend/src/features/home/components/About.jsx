import { useLanguage } from "@/i18n/Language";
export default function About() {
  const { t } = useLanguage();
  return (
    <section className="about" id="about">
      <div className="wrap about-inner">
        <div className="about-copy">
          <p className="eyebrow">{t("About Samarth AI")}</p>
          <h2 className="section-title">
            {t("Built for the way rural India already communicates")}
          </h2>
          <p>
            {t(
              "Get guidance on starting a business, finding loans and applying for government schemes in your own language.",
            )}
          </p>
          <p>
            {t(
              "Samarth AI was built with input from farmers, self-help groups, and rural bank officers across India, so that the help it gives is as practical on the ground as it sounds on the call.",
            )}
          </p>
        </div>
        <div className="about-stats">
          <div>
            <strong>{t("2.4L+")}</strong>
            <span>{t("Farmers helped")}</span>
          </div>
          <div>
            <strong>18,000+</strong>
            <span>{t("Villages reached")}</span>
          </div>
          <div>
            <strong>12</strong>
            <span>{t("Voice languages")}</span>
          </div>
          <div>
            <strong>21</strong>
            <span>{t("States & UTs live")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
