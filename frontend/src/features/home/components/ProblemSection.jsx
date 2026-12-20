import { useLanguage } from "@/i18n/Language";
export default function ProblemSection() {
  const { t } = useLanguage();
  return (
    <p>
      {t(
        "Finding the right scheme or loan can mean searching several websites, visiting offices and making sense of unfamiliar terms.",
      )}
    </p>
  );
}
