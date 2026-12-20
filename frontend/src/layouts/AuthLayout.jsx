import { LanguagePicker, useLanguage } from "@/i18n/Language";
import Brand from "@/components/common/Brand";
import { Link } from "react-router-dom";

export default function AuthLayout({ children }) {
  const { t } = useLanguage();
  return (
    <div className="login-page">
      <header className="page-header">
        <Link to="/" className="brand" aria-label={t("Samarth AI home")}>
          <Brand />
        </Link>
        <Link to="/" className="back-link">
          {t("← Back")}
        </Link>
        <LanguagePicker />
      </header>
      {children}
    </div>
  );
}
