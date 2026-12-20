import { useLanguage } from "@/i18n/Language";
import ServiceBackdrop from "@/components/common/ServiceBackdrop";
import photo from "@/assets/images/services/rupee.jpg";
import LoanForm from "@/features/loans/components/LoanForm";
import MainLayout from "@/layouts/MainLayout";
import PageHeader from "@/components/navigation/PageHeader";
import { useAdvisoryForm } from "@/features/business/hooks/useAdvisoryForm";
import { getContext } from "@/features/loans/services/loanService";
export default function LoanSupportPage() {
  const { t } = useLanguage();
  const submit = useAdvisoryForm(getContext);
  return (
    <MainLayout title="Get Loan Support — Samarth AI">
      <PageHeader />
      <ServiceBackdrop photo={photo} />
      <main className="start-inner wrap">
        <h1>{t("Get Loan Support")}</h1>
        <p className="subtitle">
          {t(
            "Tell us about your business and funding needs. Samarth will help you understand suitable loan and financing options.",
          )}
        </p>
        <div className="form-card" role="region" aria-labelledby="loan-heading">
          <LoanForm submit={submit} />
        </div>
      </main>
    </MainLayout>
  );
}
