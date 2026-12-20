import { useLanguage } from "@/i18n/Language";
export function SectionFooter({ prefix }) {
  const { t } = useLanguage();
  return (
    <footer className={prefix + "-footer"}>
      {t("© 2026 Samarth AI · Your partner at every step")}
    </footer>
  );
}
