import {Photo} from "@/access/Preferences";
import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useLanguage } from "@/i18n/Language";
import { plants } from "../home-farming/plants";
import { calendar, localForecast } from "./plan";
import "./DailyPlan.css";

const intervals = {
  1: "Every day",
  2: "Every 2 days",
  3: "Every 3 days",
  7: "Every week",
};
const outcomes = {
  done: "Completed",
  postponed: "Postponed",
  dismissed: "Dismissed",
};
const plantFor = (id) => plants.find((p) => p.id === id);

export function PlanReminder({ plan }) {
  const { t } = useLanguage();
  const due = plan.plots?.filter((p) => p.remind && p.next_due <= plan.today);
  if (!due?.length) return null;
  return (
    <div className="plan-reminder" role="status">
      <a href="#daily-plan">
        {t("Your farm tasks are ready.")} · {t("View tasks")} ({due.length}) ↓
      </a>
    </div>
  );
}

function AddPlot({ plan, initial, close }) {
  const { t } = useLanguage();
  const [crop, setCrop] = useState(initial?.id || plants[0].id);
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const fields = {
      label: form.get("label").trim(),
      crop: crop === "other" ? form.get("custom").trim() : crop,
      sown: form.get("sown") || null,
      interval_days: Number(form.get("interval")),
      remind: form.has("remind"),
    };
    if (fields.label && fields.crop && (await plan.change("add", fields)))
      close();
  }
  return (
    <form className="plot-form" onSubmit={submit}>
      <label>
        {t("Plot or pot name")}
        <input name="label" required maxLength={60} pattern={".*\\S.*"} />
      </label>
      <label>
        {t("Crop")}
        <select
          name="crop"
          value={crop}
          onChange={(e) => setCrop(e.target.value)}
        >
          {plants.map((p) => (
            <option key={p.id} value={p.id}>
              {t(p.name)}
            </option>
          ))}
          <option value="other">{t("Other crop")}</option>
        </select>
      </label>
      {crop === "other" && (
        <label>
          {t("Crop name")}
          <input name="custom" required maxLength={60} pattern={".*\\S.*"} />
        </label>
      )}
      <label>
        {t("Sowing date (optional)")}
        <input type="date" name="sown" min="1900-01-01" max="2100-12-31" />
      </label>
      <label>
        {t("Check every")}
        <select name="interval">
          {Object.entries(intervals).map(([days, label]) => (
            <option value={days} key={days}>
              {t(label)}
            </option>
          ))}
        </select>
      </label>
      <label className="plot-opt">
        <input type="checkbox" name="remind" />
        {t("Remind me on the dashboard when care is due")}
      </label>
      <div className="plot-controls">
        <button className="plan-primary" disabled={plan.busy}>
          {t("Add to my plan")}
        </button>
        <button type="button" onClick={close} disabled={plan.busy}>
          {t("Cancel")}
        </button>
      </div>
    </form>
  );
}

export default function DailyPlan({ plan, weather }) {
  const { t, locale } = useLanguage();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const initial = plantFor(params.get("plant"));
  const [adding, setAdding] = useState(Boolean(initial));
  const [limit, setLimit] = useState(4);
  function closeForm() {
    setAdding(false);
    if (initial) navigate("/dashboard#daily-plan", { replace: true });
  }
  const { plots, today, now, busy, error, change } = plan;
  const forecast = localForecast(weather, now);
  const date = (day) =>
    new Date(day + "T00:00:00Z").toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  const due = plots?.filter((p) => p.next_due <= today) ?? [];
  const upcoming = plots?.filter((p) => p.next_due > today) ?? [];
  function row(plot) {
    const plant = plantFor(plot.crop);
    const active = plot.next_due <= today;
    const starting = plot.sown === today;
    return (
      <article className="plot-row" key={plot.id}>
        {plant && <Photo src={plant.photo} alt="" loading="lazy" />}
        <div className="plot-info">
          <h4>
            {plot.label} · {plant ? t(plant.name) : plot.crop}
          </h4>
          <small>
            {t(intervals[plot.interval_days])}
            {plot.sown && " · " + t("Sown") + " " + date(plot.sown)}
          </small>
          {active ? (
            <>
              <p className="plan-reason">
                {t(starting ? "Planting day" : "Scheduled care check")} ·{" "}
                {date(plot.next_due)}
              </p>
              <p>
                {t(
                  starting && plant
                    ? "Check the planting spot and review the starting guide."
                    : "Check the soil and look for changes in the leaves.",
                )}
              </p>
              {plant && <p>{t(starting ? plant.start : plant.care)}</p>}
              {forecast?.chance >= 60 && (
                <p className="plan-rain">
                  {t(
                    "Rain is likely within three hours. Check soil moisture before watering.",
                  )}{" "}
                  ({forecast.chance}%)
                </p>
              )}
            </>
          ) : (
            <p>
              {plot.last_action &&
                t(outcomes[plot.last_action]) +
                  " · " +
                  date(plot.acted_on) +
                  " · "}
              {t("Next check")} {date(plot.next_due)}
            </p>
          )}
          <div className="plot-controls">
            {active &&
              [
                ["done", "Done"],
                ["postponed", "Tomorrow"],
                ["dismissed", "Dismiss"],
              ].map(([action, label]) => (
                <button
                  type="button"
                  key={action}
                  className={action === "done" ? "plan-primary" : ""}
                  disabled={busy}
                  onClick={() => change(action, plot)}
                >
                  {t(label)}
                </button>
              ))}
            {plant && (
              <Link to={"/home-farming?plant=" + plant.id}>
                {t("Care guide")} ↗
              </Link>
            )}
          </div>
          <div className="plot-controls plot-options">
            <label>
              <input
                type="checkbox"
                checked={plot.remind}
                disabled={busy}
                onChange={() => change("remind", plot)}
              />
              {t("Reminders")}
            </label>
            <button
              disabled={busy}
              onClick={() => {
                if (window.confirm(t("Remove this planting and its schedule?")))
                  change("remove", plot);
              }}
            >
              {t("Remove")}
            </button>
          </div>
        </div>
      </article>
    );
  }
  return (
    <section
      className="daily-plan"
      id="daily-plan"
      aria-labelledby="plan-heading"
    >
      <div className="plan-heading">
        <div>
          <small>
            {date(today)} · {t("Due today")} {due.length}
          </small>
          <h3 id="plan-heading">{t("Daily farm plan")}</h3>
        </div>
        {!adding && plots && (
          <button className="plan-primary" onClick={() => setAdding(true)}>
            + {t("Add a plot or pot")}
          </button>
        )}
      </div>
      <div className="plan-weather">
        {forecast ? (
          <>
            <strong>{t(weather.location)}</strong> · {t("Forecast time")}{" "}
            {new Date(weather.forecast.time * 1000).toLocaleString(locale, {
              timeZone: "Asia/Kolkata",
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            IST
            <p>
              {forecast.stale
                ? t("Forecast out of date. Only scheduled checks are shown.")
                : t("Highest hourly rain chance over the next three hours") +
                  " · " +
                  forecast.chance +
                  "%"}
            </p>
          </>
        ) : (
          t("Local forecast unavailable. Only scheduled checks are shown.")
        )}
      </div>
      {error && (
        <div role="alert">
          {t(error)} <button onClick={plan.reload}>{t("Retry")}</button>
        </div>
      )}
      {!plots && !error && <p>{t("Loading...")}</p>}
      {adding && plots && (
        <AddPlot plan={plan} initial={initial} close={closeForm} />
      )}
      {plots && (
        <>
          <p role="status">
            {!plots.length
              ? t("Add a crop to see your first task.")
              : !due.length
                ? t("No tasks due today.")
                : null}
          </p>
          {plots.length > 0 && (
            <details className="plan-calendar">
              <summary>
                {t("Crop calendar")} · {t("Next seven days")}
              </summary>
              {calendar(plots, today).map((item) => (
                <div key={item.day}>
                  <strong>{date(item.day)}</strong>{" "}
                  <span>
                    {item.plots
                      .map(
                        (p) =>
                          p.label +
                          " · " +
                          (plantFor(p.crop)
                            ? t(plantFor(p.crop).name)
                            : p.crop),
                      )
                      .join(", ") || "—"}
                  </span>
                </div>
              ))}
            </details>
          )}
          {due.slice(0, limit).map(row)}
          {due.length > limit && (
            <button onClick={() => setLimit((n) => n + 4)}>
              {t("Show more")}
            </button>
          )}
          {upcoming.length > 0 && <h4>{t("Upcoming")}</h4>}
          {upcoming.map(row)}
        </>
      )}
    </section>
  );
}
