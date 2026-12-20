import { useLanguage } from "@/i18n/Language";
import "./Sources.css";

const notices = {
  missing: "No supporting source found.",
  unverified: "No supporting source found.",
  conflict: "The sources disagree. Confirm with the issuing authority.",
  outdated:
    "These records may be outdated. Check the source before relying on them.",
  unavailable: "Source lookup failed. Please try again.",
  needs_details: "More details are needed to check eligibility.",
};

export default function Sources({ evidence = [] }) {
  const { t, locale } = useLanguage();
  if (!evidence.length) return null;
  const sources = new Map();
  const alerts = new Set();
  for (const item of evidence) {
    if (notices[item.status]) alerts.add(notices[item.status]);
    for (const ref of item.sources ?? []) {
      if (/^https:\/\//i.test(ref.url))
        sources.set(ref.url + "|" + ref.state, ref);
    }
  }
  return (
    <span className="answer-sources">
      {[...alerts].map((text) => (
        <span className="source-alert" key={text}>
          {t(text)}
        </span>
      ))}
      {sources.size > 0 && <strong>{t("Sources consulted")}</strong>}
      {[...sources].map(([key, ref]) => {
        const date = ref.checked || ref.updated;
        return (
          <a href={ref.url} key={key} target="_blank" rel="noopener noreferrer">
            <span>{ref.name} ↗</span>
            <small>
              {[
                t(ref.state),
                date
                  ? t(ref.checked ? "Last checked" : "Updated") +
                    " " +
                    new Date(date + "T00:00:00Z").toLocaleDateString(locale, {
                      timeZone: "UTC",
                      dateStyle: "medium",
                    })
                  : null,
                !ref.checked ? t("Review date unavailable") : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </a>
        );
      })}
    </span>
  );
}
