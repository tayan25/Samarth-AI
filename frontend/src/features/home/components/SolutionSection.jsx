import { useLanguage } from "@/i18n/Language";
export default function SolutionSection() {
  const { t } = useLanguage();
  return (
    <p>
      {t(
        "With Samarth, you can start with a question. Explain what you want to do and get practical guidance in everyday language.",
      )}
    </p>
  );
}
