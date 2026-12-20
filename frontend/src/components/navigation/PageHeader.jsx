import { LanguagePicker, useLanguage } from "@/i18n/Language";
import Brand from "@/components/common/Brand";
import { Link } from "react-router-dom";
export default function PageHeader() {
  const { t } = useLanguage();
  return (
    <header className="page-header">
      <Link className="brand" to="/dashboard">
        <Brand />
      </Link>
      <Link className="back-link" to="/dashboard">
        {t("← Back")}
        <span> {t("to Samarth")}</span>
      </Link>
      <LanguagePicker />
    </header>
  );
}
