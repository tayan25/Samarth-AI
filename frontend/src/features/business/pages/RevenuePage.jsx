import { useLanguage } from "@/i18n/Language";
import RevenueModel from "@/features/business/components/RevenueModel";
import MainLayout from "@/layouts/MainLayout";
import css from "./RevenuePage.css?raw";
import PageHeader from "@/components/navigation/PageHeader";
import { SectionFooter } from "@/layouts/SectionLayout";
export default function RevenuePage() {
  const { t } = useLanguage();
  return (
    <MainLayout title="Revenue Model | Samarth AI" css={css}>
      <div className="revenue-page">
        <PageHeader />
        <main className="revenue-main">
          <section className="revenue-title">
            <div className="revenue-badge"> {t("💼 Business Model")} </div>
            <h1>
              {t("Making Samarth")} <em>{t("sustainable.")}</em>
            </h1>
            <p>
              {t(
                "Samarth is designed to keep essential assistance accessible while creating multiple sustainable revenue streams through premium services, partnerships and institutional adoption.",
              )}
            </p>
          </section>
          <RevenueModel />
          <section className="sustainability">
            <h2> {t("A diversified revenue model")} </h2>
            <p>
              {t(
                "Instead of depending on a single source of income, Samarth can combine consumer, partnership and institutional models to build long-term sustainability.",
              )}
            </p>
            <div className="sustainability-points">
              <span className="sustainability-point">
                {t("Accessible Free Tier")}
              </span>
              <span className="sustainability-point">
                {" "}
                {t("Premium Services")}{" "}
              </span>
              <span className="sustainability-point">
                {" "}
                {t("B2B Partnerships")}{" "}
              </span>
              <span className="sustainability-point">
                {t("Institutional Licensing")}
              </span>
              <span className="sustainability-point">
                {" "}
                {t("Enterprise APIs")}{" "}
              </span>
            </div>
          </section>
        </main>
        <SectionFooter prefix="revenue" />
      </div>
    </MainLayout>
  );
}
