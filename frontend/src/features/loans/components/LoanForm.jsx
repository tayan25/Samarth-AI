import { useLanguage } from "@/i18n/Language";
import GuidedForm from "@/features/business/components/GuidedForm";
export default function LoanForm({ submit }) {
  const { t } = useLanguage();
  return (
    <GuidedForm formId="loan" submit={submit}>
      <div className="actions">
        <button type="submit" className="primary-btn">
          {t("Find Loan Options →")}
        </button>
      </div>
      <p className="form-note">
        {t(
          "Samarth will use the information you provide to identify potentially relevant financing options. Final loan eligibility and approval are decided by the lender.",
        )}
      </p>
    </GuidedForm>
  );
}
