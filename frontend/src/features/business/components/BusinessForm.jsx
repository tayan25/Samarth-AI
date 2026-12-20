import { useLanguage } from "@/i18n/Language";
import GuidedForm from "@/features/business/components/GuidedForm";
export default function BusinessForm({ submit }) {
  const { t } = useLanguage();
  return (
    <GuidedForm formId="business" submit={submit}>
      <div className="actions">
        <button type="submit" className="primary-btn">
          {t("Continue →")}
        </button>
      </div>
    </GuidedForm>
  );
}
