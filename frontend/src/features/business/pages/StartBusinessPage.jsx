import { useLanguage } from "@/i18n/Language";
import ServiceBackdrop from "@/components/common/ServiceBackdrop";
import photo from "@/assets/images/services/shop.jpg";
import BusinessForm from "@/features/business/components/BusinessForm";
import MainLayout from "@/layouts/MainLayout";
import PageHeader from "@/components/navigation/PageHeader";
import { useAdvisoryForm } from "@/features/business/hooks/useAdvisoryForm";
import { getContext } from "@/features/business/services/businessService";
export default function StartBusinessPage() {
  const { t } = useLanguage();
  const submit = useAdvisoryForm(getContext);
  return (
    <MainLayout title="Start a New Business — Samarth AI">
      <PageHeader />
      <ServiceBackdrop photo={photo} />
      <main className="start-inner wrap">
        <h1>{t("Start a New Business")}</h1>
        <p className="subtitle">
          {t(
            "Tell us about your idea and we'll help you understand the first steps.",
          )}
        </p>
        <div
          className="form-card"
          role="region"
          aria-labelledby="start-heading"
        >
          <BusinessForm submit={submit} />
        </div>
      </main>
    </MainLayout>
  );
}
