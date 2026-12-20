import { useLanguage } from "@/i18n/Language";
import PartnerGrid from "@/features/partnerships/components/PartnerGrid";
import MainLayout from "@/layouts/MainLayout";
import css from "./PartnershipsPage.css?raw";
import PageHeader from "@/components/navigation/PageHeader";
import { SectionFooter } from "@/layouts/SectionLayout";
export default function PartnershipsPage() {
  const { t } = useLanguage();
  return (
    <MainLayout title="Partnerships | Samarth AI" css={css}>
      <div className="partnership-page">
        <PageHeader />
        <main className="partnership-main">
          <section className="partnership-title">
            <div className="partnership-badge">
              {" "}
              {t("🤝 Partnership Ecosystem")}{" "}
            </div>
            <h1>
              {t("Building an")} <em>{t("ecosystem")}</em>{" "}
              {t("around rural India.")}
            </h1>
            <p>
              {t(
                "Samarth can connect rural entrepreneurs with organizations across agriculture, finance, government and digital awareness to create a sustainable support ecosystem.",
              )}
            </p>
          </section>
          <div className="ecosystem-note">
            <strong>{t("Potential Partnership Opportunities:")}</strong>{" "}
            {t(
              "The organizations and categories shown below represent potential future collaborations, not confirmed partnerships.",
            )}
          </div>
          <PartnerGrid />
          <section className="revenue-section">
            <h2> {t("How partnerships can support Samarth")} </h2>
            <p>
              {t(
                "A partnership ecosystem can create sustainable revenue while keeping essential assistance accessible to rural users.",
              )}
            </p>
            <div className="revenue-pills">
              <span className="revenue-pill">
                {" "}
                {t("Referral & Lead Generation")}{" "}
              </span>
              <span className="revenue-pill">
                {" "}
                {t("Institutional Licensing")}{" "}
              </span>
              <span className="revenue-pill">
                {" "}
                {t("Implementation & Support")}{" "}
              </span>
              <span className="revenue-pill">
                {" "}
                {t("Enterprise Partnerships")}{" "}
              </span>
            </div>
          </section>
        </main>
        <SectionFooter prefix="partnership" />
      </div>
    </MainLayout>
  );
}
