import { useLanguage } from "@/i18n/Language";
import ServiceBackdrop from "@/components/common/ServiceBackdrop";
import photo from "@/assets/images/services/call.jpg";
import SupportOptions from "@/features/support/components/SupportOptions";
import MainLayout from "@/layouts/MainLayout";
import css from "./CallSupportPage.css?raw";
import PageHeader from "@/components/navigation/PageHeader";
export default function CallSupportPage() {
  const { t } = useLanguage();
  return (
    <MainLayout title="Call Support — Samarth AI" css={css}>
      <PageHeader />
      <ServiceBackdrop photo={photo} />
      <main className="support-inner wrap">
        <h1>{t("Call Support")}</h1>
        <p className="subtitle">
          {t(
            "Need help with your business, loans, or government schemes? Choose the support option that works best for you.",
          )}
        </p>
        <SupportOptions />
      </main>
    </MainLayout>
  );
}
