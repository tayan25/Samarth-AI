import { useLanguage } from "@/i18n/Language";
export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none">
        <path
          d="M20 5C13 10 9 17 9 24c0 6.6 5 10 11 10s11-3.4 11-10c0-7-4-14-11-19Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M20 34V18"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M20 22c-3-3-5-3-8-2M20 26c3-3 5-3 8-2"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export default function Brand() {
  const { t } = useLanguage();
  return (
    <>
      <BrandMark />
      <span className="brand-text">
        <span className="brand-name">
          {t("Samarth")} <em>{t("AI")}</em>
        </span>
        <span className="brand-tagline">{t("Your partner at every step")}</span>
      </span>
    </>
  );
}
