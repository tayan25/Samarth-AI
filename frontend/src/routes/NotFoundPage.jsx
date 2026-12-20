import { LanguagePicker, useLanguage } from "@/i18n/Language";
import { Link } from "react-router-dom";
import MainLayout from "@/layouts/MainLayout";
export default function NotFoundPage() {
  const { t } = useLanguage();
  return (
    <MainLayout title="Page not found — Samarth AI">
      <div className="standalone-language">
        <LanguagePicker />
      </div>
      <main className="missing-page">
        <h1>{t("Page not found")}</h1>
        <Link className="back-link" to="/">
          {t("← Back to Samarth")}
        </Link>
      </main>
    </MainLayout>
  );
}
