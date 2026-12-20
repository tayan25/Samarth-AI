import { tools } from "../tools";
export { tools } from "../tools";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/i18n/Language";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getProfile } from "@/features/profile/services/profileService";
import { fresh } from "@/features/weather/outlook";
import Icon from "./LandingIcons";
import { suggestions } from "../suggestions";
import { labels } from "../../applications/programs";
import "./FarmOverview.css";
import { Count, LoadingLine } from "@/components/common/Motion";

const paths = {
  weather:
    "M4 18a4 4 0 0 1 1-7.9A6 6 0 0 1 17 11a3.5 3.5 0 1 1 1 7H4 M15 5a4 4 0 0 1 6 5",
  plan: "M4 5h16v16H4z M8 3v4m8-4v4M4 10h16m-11 5 2 2 4-4",
  bell: "M5 10a7 7 0 0 1 14 0v4l2 4H3l2-4zM10 21h4",
  garden:
    "M2 11 12 3l10 8M5 9v12h14V9M12 21v-5m0 1q-4 0-4-4 4 0 4 4Zm0-2q0-4 4-4 0 4-4 4Z",
  ledger: "M20 8H4a2 2 0 0 1 0-4h13v4M2 6v12a2 2 0 0 0 2 2h16V8m0 4h-6v4h6",
  market: "M3 4v16h18M7 15l5-6 3 3 6-7m-6 0h6v6",
  people:
    "M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2c0-6 16-6 16 0v2m-1-17a4 4 0 0 1 0 8m2 3q4 1 3 6",
  list: "M5 4h14v17H5zM8 9h8M8 13h8M8 17h4",
};
export function Glyph({ name }) {
  return name === "doctor" || paths[name] ? (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "doctor" ? (
        <>
          <path d="M3 21 13 11M6 18C1 5 14 7 21 3c0 11-3 18-15 15Z" />
          <circle cx="17" cy="17" r="5.5" fill="var(--gold-light)" />
          <path d="M17 14.5v5m-2.5-2.5h5" />
        </>
      ) : (
        <>
          {name === "garden" && (
            <path d="M5 9 12 3l7 6" fill="var(--gold-light)" />
          )}
          {name === "market" && (
            <path
              d="M7 15l5-6 3 3 6-7v15H7Z"
              fill="var(--gold-light)"
              stroke="none"
            />
          )}
          {name === "ledger" && (
            <path d="M14 12h6v4h-6z" fill="var(--gold-light)" stroke="none" />
          )}
          {name === "people" && (
            <circle
              cx="10"
              cy="8"
              r="4"
              fill="var(--gold-light)"
              stroke="none"
            />
          )}
          <path d={paths[name]} />
        </>
      )}
    </svg>
  ) : (
    <Icon name={name} />
  );
}
function Advice({ plan, weather, alerts, owner, ask, children }) {
  const { t, locale } = useLanguage();
  const key = "samarth.suggestions." + owner;
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(key); } catch { return null; }
  });
  const [selected, select] = useState(null);
  const cards = suggestions(plan, weather, alerts);
  const index = Math.max(0, cards.findIndex(card => card.key === selected));
  const card = cards[index];
  if (!card) return children;
  function toggle() {
    const day = hidden === plan.today ? null : plan.today;
    setHidden(day);
    select(null);
    try {
      if (day) localStorage.setItem(key, day);
      else localStorage.removeItem(key);
    } catch { /* Keep the choice in memory. */ }
  }
  if (hidden === plan.today) return (
    <button type="button" className="advice-restore" onClick={toggle}>{t("Show suggestions")}</button>
  );
  const when = card.time
    ? new Date(card.time * 1000).toLocaleString(locale, {
        timeZone: weather.outlook.zone, weekday:"short", hour:"2-digit", minute:"2-digit",
      })
    : card.day === plan.today ? t("Due today") : card.day > plan.today ? t("Tomorrow") : card.day;
  const context = card.time ? weather.location : card.program ? labels(t)[card.program] : card.label;
  const reason = card.rain ? "Rain expected. Check soil moisture before watering." : card.title;
  const question = [card.time ? t("Forecast risks · next 24 hours") : t(card.key === "start" ? "Daily farm plan" : "Reminders"),
    t(reason), t("What should I do first?")].join(" — ");
  return (
    <section className="brief-next farm-advice" aria-label={t("Plan your next step")}>
      <a href={card.href} aria-live="polite">
        <span>
          <small>{t(card.time ? "Forecast risks · next 24 hours" : "Plan your next step")}{when && " · " + when}</small>
          {context && <bdi>{context} · </bdi>}{t(card.title)}
          {card.rain && <span className="advice-reason">{t(reason)}</span>}
        </span>
        <Icon name="arrow" />
      </a>
      <div>
        <button type="button" onClick={() => ask(question)}>{t("Ask Samarth")}</button>
        {cards.length > 1 && <button type="button" onClick={() => select(cards[(index+1)%cards.length].key)}>
          {t("Next")} · {index+1}/{cards.length}
        </button>}
        <button type="button" onClick={toggle}>{t("Hide for today")}</button>
      </div>
    </section>
  );
}

export function FarmOverview({ plan, weather, alerts, applications, ask }) {
  const user = useAuth();
  const { t, locale } = useLanguage();
  const [fullName, setName] = useState(user.user_metadata?.full_name);
  useEffect(() => {
    let active = true;
    getProfile(user.id, "full_name")
      .then((row) => {
        if (active && row?.full_name) setName(row.full_name);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user.id]);
  const first =
    typeof fullName === "string" ? fullName.trim().split(/\s+/)[0] : "";
  const hour = new Date(plan.now + 330 * 60000).getUTCHours();
  const greeting =
    hour < 12
      ? t("Good morning")
      : hour < 17
        ? t("Good afternoon")
        : t("Good evening");
  const date = new Intl.DateTimeFormat(locale + "-IN", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(plan.now);
  const due = plan.plots?.filter((p) => p.next_due <= plan.today) ?? [];
  const current =
    weather &&
    !weather.fallback &&
    fresh(weather.forecast?.time, plan.now) &&
    Number.isFinite(weather.temperature);
  const loading = <LoadingLine>{t("Loading...")}</LoadingLine>;
  const unavailable = t("Unavailable");
  const alert = alerts.due[0];
  const incomplete = applications === null || plan.error || !current;
  const next = alert
    ? [alert.href || "#notifications", t(alert.title)]
    : plan.error
      ? ["#daily-plan", t("Please try again.")]
      : !plan.plots
        ? null
        : due.length
          ? ["#daily-plan", t("View tasks")]
          : !plan.plots.length
            ? ["#daily-plan", t("Add a crop to see your first task.")]
            : ["#daily-plan", t("Crop calendar")];
  return (
    <div className="farm-brief" data-temperature={current ? weather.temperature : undefined}>
      <p className="eyebrow">
        <svg className="farm-sprig" viewBox="0 0 36 30" aria-hidden="true">
          <path
            fill="currentColor"
            d="M16 21C7 23 3 16 1 9c10 1 16 4 15 12ZM18 17C17 6 25 3 35 1c-3 10-8 17-17 16Z"
          />
          <path
            d="M7 13q9 6 10 13 1-13 13-21"
            fill="none"
            stroke="var(--cream)"
            strokeWidth="1.3"
          />
          <path
            d="M17 29q0-8 3-13"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
          />
          <circle cx="12" cy="5" r="3" fill="var(--gold)" />
        </svg>
        {t("My farm")} <span>·</span> {date}
      </p>
      <h1>
        {greeting}
        {first && (
          <>
            , <em>{first}</em>
          </>
        )}
      </h1>
      <div className="brief-metrics">
        <a href="#farm-weather">
          <Glyph name="weather" />
          <span>{t("Local weather")}</span>
          <strong>
            {current
              ? weather.temperature + "°C"
              : weather === undefined
                ? loading
                : unavailable}
          </strong>
          {current && <small>{t(weather.location.split(",")[0])}</small>}
        </a>
        <a href="#daily-plan">
          <Glyph name="plan" />
          <span>{t("Due today")}</span>
          <strong>
            {plan.error ? unavailable : plan.plots ? <Count value={due.length}/> : loading}
          </strong>
          <small>{t("Daily farm plan")}</small>
        </a>
        <a href="#notifications">
          <Glyph name="bell" />
          <span>{t("Reminders")}</span>
          <strong>
            <Count value={alerts.due.length ||
              ((!plan.plots && !plan.error) ||
              applications === undefined ||
              weather === undefined
                ? loading
                : incomplete
                  ? "—"
                  : 0)} />
          </strong>
          <small>{t("Due now")}</small>
        </a>
      </div>
      <Advice plan={plan} weather={weather} alerts={alerts} owner={user.id} ask={ask}>
      {next && (
        <a className="brief-next" href={next[0]}>
          <span>
            <small>{t("Plan your next step")}</small>
            {alert?.label && <bdi>{alert.label} · </bdi>}
            {!alert && due.length > 0 && !plan.error && (
              <bdi>{due[0].label} · </bdi>
            )}
            {next[1]}
          </span>
          <Icon name="arrow" />
        </a>
      )}
      </Advice>
    </div>
  );
}

function readRecent(key) {
  try {
    const rows = JSON.parse(sessionStorage.getItem(key));
    if (Array.isArray(rows))
      return rows
        .filter(
          (r) =>
            typeof r?.url === "string" &&
            Number.isSafeInteger(r.at) &&
            r.at > 0 &&
            r.at <= Date.now(),
        )
        .slice(0, 3);
  } catch {
    /* Optional on devices that block storage. */
  }
  return [];
}
export function Shortcuts({ owner }) {
  const { t, locale } = useLanguage();
  const key = "samarth.tools." + owner;
  const [recent, setRecent] = useState(() => readRecent(key));
  const options = tools(t);
  useEffect(() => {
    const targets = new Set(tools((x) => x).map(([url]) => url));
    function track(event) {
      const link = event.target.closest("a");
      let url = link?.getAttribute("href");
      if (!url && event.target.closest("button, summary")) {
        const section = event.target.closest("section[id]");
        if (section) url = "#" + section.id;
      }
      if (!targets.has(url)) return;
      if (url === "#farm-ledger" && link) {
        const panel = document.querySelector("#farm-ledger details");
        if (panel) panel.open = true;
      }
      const next = [
        { url, at: Date.now() },
        ...recent.filter((r) => r.url !== url),
      ].slice(0, 3);
      // Save before React Router can unmount the dashboard.
      try {
        sessionStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Keep in-memory links when storage is disabled.
      }
      setRecent(next);
    }
    document.addEventListener("click", track, true);
    return () => document.removeEventListener("click", track, true);
  }, [key, recent]);
  function entry([url, icon, label]) {
    const content = (
      <>
        <Glyph name={icon} />
        <span>{label}</span>
      </>
    );
    return url.startsWith("#") ? (
      <a key={url} href={url}>
        {content}
      </a>
    ) : (
      <Link key={url} to={url}>
        {content}
      </Link>
    );
  }
  return (
    <nav className="wrap farm-hub" aria-label={t("Quick navigation")}>
      <h2>{t("Quick navigation")}</h2>
      <div className="hub-grid">{options.slice(0, 6).map(entry)}</div>
      <details>
        <summary>{t("More tools")}</summary>
        <div className="hub-grid">{options.slice(6).map(entry)}</div>
      </details>
      {recent.length > 0 && (
        <div className="hub-recent">
          <strong>{t("Recently used")}</strong>
          {recent.map(({ url, at }) => {
            const tool = options.find(([path]) => path === url);
            if (!tool) return null;
            const text = (
              <>
                {tool[2]}{" "}
                <time>
                  {new Date(at).toLocaleTimeString(locale, {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </>
            );
            return url.startsWith("#") ? (
              <a key={url} href={url}>
                {text}
              </a>
            ) : (
              <Link key={url} to={url}>
                {text}
              </Link>
            );
          })}
        </div>
      )}
    </nav>
  );
}
