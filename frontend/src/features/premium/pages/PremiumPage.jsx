import { useLanguage } from "@/i18n/Language";
import PremiumPlans from "@/features/premium/components/PremiumPlans";
import MainLayout from "@/layouts/MainLayout";
import css from "./PremiumPage.css?raw";
import PageHeader from "@/components/navigation/PageHeader";
import { SectionFooter } from "@/layouts/SectionLayout";
export default function PremiumPage() {
  const { t } = useLanguage();
  return (
    <MainLayout title="Premium | Samarth AI" css={css}>
      <div className="premium-page">
        <PageHeader />
        <section className="premium-hero">
          <div className="premium-badge"> {t("⭐ Premium Experience")} </div>
          <h1>
            {t("More power.")}
            <br />
            <em>{t("More possibilities.")}</em>
          </h1>
          <p>
            {t(
              "Samarth Premium is designed for users who need deeper business insights, personalized recommendations and advanced AI assistance.",
            )}
          </p>
          <div className="premium-coming"> {t("Coming Soon")} </div>
        </section>
        <PremiumPlans />
        <section className="premium-note">
          <div className="premium-note-box">
            <h3>{t("Built to grow with your needs")}</h3>
            <p>
              {t(
                "Samarth's premium ecosystem can support advanced AI capabilities while keeping essential assistance accessible to rural users.",
              )}
            </p>
          </div>
        </section>
        <section className="organization-section">
          <div className="organization-box">
            <div className="organization-label"> {t("FOR ORGANIZATIONS")} </div>
            <h2>{t("Empowering organizations to reach more users")}</h2>
            <p>
              {t(
                "Samarth can support FPOs, NGOs, financial institutions, government programs and other organizations through customized AI assistance and institutional access.",
              )}
            </p>
            <div className="organization-options">
              <div className="organization-option">
                <strong>{t("Institutional Access")}</strong>
                <span>
                  {t("Organization-wide access for users and teams.")}
                </span>
              </div>
              <div className="organization-option">
                <strong>{t("Customized Knowledge")}</strong>
                <span>
                  {t(
                    "Verified organization-specific information and guidance.",
                  )}
                </span>
              </div>
              <div className="organization-option">
                <strong>{t("Implementation & Support")}</strong>
                <span>
                  {t("Deployment, customization and ongoing support.")}
                </span>
              </div>
            </div>
            <div className="organization-note">
              {t("Future B2B & B2B2C offering")}
            </div>
          </div>
        </section>
        <SectionFooter prefix="premium" />
      </div>
    </MainLayout>
  );
}
