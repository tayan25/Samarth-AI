import { useLanguage } from "@/i18n/Language";
import ServiceBackdrop from "@/components/common/ServiceBackdrop";
import photo from "@/assets/images/paddy.jpg";
import SchemeCard from "../components/SchemeCard";
import EligibilityChecker from "@/features/schemes/components/EligibilityChecker";
import MainLayout from "@/layouts/MainLayout";
import css from "./GovernmentSchemesPage.css?raw";
import PageHeader from "@/components/navigation/PageHeader";
import { useAdvisoryForm } from "@/features/business/hooks/useAdvisoryForm";
import { getContext } from "@/features/schemes/services/schemeService";
export default function GovernmentSchemesPage() {
  const { t } = useLanguage();
  const submit = useAdvisoryForm(getContext);
  return (
    <MainLayout title="Government Schemes — Samarth AI" css={css}>
      <PageHeader />
      <ServiceBackdrop photo={photo} />
      <main className="schemes-inner wrap">
        <h1>{t("Government Schemes")}</h1>
        <p className="subtitle">
          {t(
            "Government support can be difficult to find and understand. Tell Samarth a little about yourself and your work, and we can help you discover schemes that may be relevant to you.",
          )}
        </p>
        <div className="scheme-grid">
          <SchemeCard
            tag="FARMERS"
            scheme="kisan"
            title={t("PM-KISAN")}
            href="https://pmkisan.gov.in/"
            action="Visit official website →"
          >
            {t(
              "Income support scheme for eligible landholding farmer families. Benefits are transferred directly to eligible beneficiaries' bank accounts.",
            )}
          </SchemeCard>
          <SchemeCard
            tag="SMALL BUSINESS"
            scheme="mudra"
            title={t("Pradhan Mantri MUDRA Yojana")}
            href="https://www.myscheme.gov.in/"
            action="Explore on myScheme →"
          >
            {t(
              "Supports eligible micro-business activities including vendors, traders, shopkeepers, service businesses and other income-generating activities.",
            )}
          </SchemeCard>
          <SchemeCard
            tag="STREET VENDORS"
            scheme="svanidhi"
            title={t("PM SVANidhi")}
            href="https://www.mohua.gov.in/"
            action="Visit official portal →"
          >
            {t(
              "A micro-credit facility designed to support street vendors and help them strengthen their livelihoods.",
            )}
          </SchemeCard>
          <SchemeCard
            tag="AGRICULTURE"
            scheme="fasal"
            title={t("PM Fasal Bima Yojana")}
            href="https://pmfby.gov.in/"
            action="Visit official website →"
          >
            {t(
              "Crop insurance support intended to protect farmers against eligible crop losses caused by specified natural risks and other covered events.",
            )}
          </SchemeCard>
        </div>
        <EligibilityChecker submit={submit} />
      </main>
    </MainLayout>
  );
}
