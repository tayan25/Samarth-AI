import { useEffect, useState } from "react";
import { useLanguage } from "@/i18n/Language";
import { labels } from "../applications/programs";
import { collect, complete, kinds, read } from "./alerts";
import "./notifications.css";
import PushSettings from "./PushSettings";

export function useDashboardAlerts(owner, plan, weather, applications) {
  const key = "samarth.notifications." + owner;
  const [data, setData] = useState(() => read(key));
  const muted = data.mutedDay === plan.today ? data.muted : [];
  const items = collect(plan, weather, applications, data.items);
  const due = items.filter((i) => i.day <= plan.today && !muted.includes(i.key));
  return { key, data, setData, muted, items, due };
}

export default function Notifications({ alerts, plan, weather, applications }) {
  const { t, locale } = useLanguage();
  const names = labels(t);
  const { key, data, setData, muted, items, due } = alerts;
  useEffect(() => {
    function reveal() {
      if (window.location.hash !== "#notifications") return;
      const panel = document.querySelector("#notifications details");
      if (panel) {
        panel.open = true;
        panel.parentElement.scrollIntoView();
      }
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(false);
  const { today } = plan;
  const upcoming = items.filter((i) => i.day > today);
  const date = new Intl.DateTimeFormat(locale + "-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  });
  const clock = new Intl.DateTimeFormat(locale + "-IN", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
  const available =
    typeof Notification !== "undefined" &&
    Notification.permission === "granted";
  useEffect(() => {
    function sync(e) {
      if (!e.key || e.key === key) setData(read(key));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key, setData]);
  useEffect(() => {
    if (!data.enabled || !available || !due.length) return;
    try {
      const receipt = key + ".sent";
      const previous = JSON.parse(localStorage.getItem(receipt));
      const sent = previous?.day === today ? previous.keys : [];
      const pending = due.filter((i) => !sent.includes(i.key));
      if (!pending.length) return;
      const notice = new Notification("Samarth AI", {
        body:
          t(pending[0].title) +
          (pending.length > 1 ? " +" + (pending.length - 1) : ""),
        tag: "samarth-farm",
      });
      notice.onclick = () => {
        window.focus();
        const panel = document.querySelector("#notifications details");
        if (panel) panel.open = true;
        document.getElementById("notifications")?.scrollIntoView();
        notice.close();
      };
      localStorage.setItem(
        receipt,
        JSON.stringify({
          day: today,
          keys: [...sent, ...pending.map((i) => i.key)],
        }),
      );
    } catch {
      setBlocked(true);
    }
  }, [key, available, due, t, today, data.enabled]);
  function save(patch) {
    const next = { ...read(key), ...patch };
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setData(next);
      setError("");
      return true;
    } catch {
      setError("Could not save on this device.");
      return false;
    }
  }
  async function toggle() {
    if (data.enabled) {
      save({ enabled: false });
      setBlocked(false);
      return;
    }
    try {
      if ((await Notification.requestPermission()) !== "granted") throw Error();
      setBlocked(false);
      save({ enabled: true });
    } catch {
      setBlocked(true);
    }
  }
  function add(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const item = {
      ...fields,
      id: crypto.randomUUID(),
      label: fields.label.trim(),
      repeat: Number(fields.repeat),
    };
    if (item.label && save({ items: [...read(key).items, item] })) form.reset();
  }
  function row(i) {
    return (
      <li key={i.key}>
        <div>
          <strong>{t(i.title)}</strong>
          <span>
            {i.time
              ? t(weather.location) +
                " · " +
                clock.format(i.time * 1000) +
                " IST"
              : (i.program ? names[i.program] : i.label) +
                " · " +
                date.format(new Date(i.day + "T00:00:00Z"))}
          </span>
        </div>
        <div className="notice-actions">
          {i.href && (
            <a href={i.href}>
              {t(
                i.kind === "rain"
                  ? "Local weather"
                  : i.kind === "water"
                    ? "View tasks"
                    : "Application checklist",
              )}{" "}
              ↗
            </a>
          )}
          {i.manual && i.day <= today && (
            <button
              onClick={() =>
                save({ items: complete(read(key).items, i.id, today) })
              }
            >
              {t("Complete reminder")}
            </button>
          )}
          {i.day <= today && !muted.includes(i.key) && (
            <button
              onClick={() =>
                save({ mutedDay: today, muted: [...muted, i.key] })
              }
            >
              {t("Mute for today")}
            </button>
          )}
          {i.manual && (
            <button
              onClick={() =>
                save({ items: read(key).items.filter((r) => r.id !== i.id) })
              }
            >
              {t("Remove reminder")}
            </button>
          )}
        </div>
      </li>
    );
  }
  return (
    <section id="notifications" className="wrap alerts-box">
      <details>
        <summary>
          <svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <path d="M5 10a7 7 0 0 1 14 0v4l2 4H3l2-4zM10 21h4" />
          </svg>
          {t("Smart notifications")}{" "}
          <b aria-live="polite">
            {due[0]?.kind === "rain" && t(due[0].title) + " · "}
            {t("Due now")} · {due.length}
          </b>
        </summary>
        <div className="alerts-body">
          <label>
            <input type="checkbox" checked={data.enabled} onChange={toggle} />{" "}
            {t("Browser alerts")}
          </label>
          <p>
            {t(
              "Only while this dashboard is open. Added reminders are saved on this device for this account.",
            )}
          </p>
          {(blocked || (data.enabled && !available)) && (
            <p role="alert">
              {t("Browser alerts unavailable. Check browser permissions.")}
            </p>
          )}
          {(applications === null ||
            plan.error ||
            weather === null ||
            weather?.fallback) && (
            <p role="status">
              {t("Alerts may be incomplete. Refresh to retry.")}
            </p>
          )}
          <PushSettings />
          {error && <p role="alert">{t(error)}</p>}
          {due.length ? (
            <ul>{due.map(row)}</ul>
          ) : (
            <p>{t("No reminders due")}</p>
          )}
          {muted.length > 0 && (
            <ul>{items.filter((i) => muted.includes(i.key)).map(row)}</ul>
          )}
          {upcoming.length > 0 && (
            <>
              <h3>{t("Upcoming")}</h3>
              <ul>{upcoming.map(row)}</ul>
            </>
          )}
          <h3>{t("Add reminder")}</h3>
          <p>{t("Based on dates you enter. Confirm official deadlines.")}</p>
          <form onSubmit={add}>
            <label>
              {t("Reminder type")}
              <select name="kind">
                {Object.entries(kinds).map(([k, label]) => (
                  <option key={k} value={k}>
                    {t(label)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Plot or application name")}
              <input name="label" required maxLength={70} pattern={".*\\S.*"} />
            </label>
            <label>
              {t("Reminder date")}
              <input
                type="date"
                name="day"
                min={today}
                defaultValue={today}
                required
              />
            </label>
            <label>
              {t("Repeat after this many days (0 for once)")}
              <input
                type="number"
                min="0"
                max="365"
                name="repeat"
                defaultValue="0"
                required
              />
            </label>
            <button>{t("Add reminder")}</button>
          </form>
        </div>
      </details>
    </section>
  );
}
