import { useLanguage } from "@/i18n/Language";
export default function SchemeCard({ scheme, tag, title, href, action, children }) {
  const { t } = useLanguage();
  return (
    <article className="scheme-card" data-scheme={scheme}>
      <span className="scheme-tag">{t(tag)}</span>
      <h2>{t(title)}</h2>
      <p>{children}</p>
      <a
        className="scheme-link"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t(action)}
      </a>
    </article>
  );
}
