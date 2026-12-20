import { useState, useEffect, useRef, useMemo } from "react";
import { useLanguage } from "@/i18n/Language";
import { plants } from "@/features/home-farming/plants";
import { localForecast } from "@/features/daily-plan/plan";
import { splitDays, warnings, interval, fresh } from "../outlook";
import WeatherIcon from "./WeatherIcon";
import "./FarmForecast.css";

function Listen({ text, locale, blocked }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState("");
  const current = useRef(null);
  function stop() {
    if (current.current) {
      current.current = null;
      window.speechSynthesis?.cancel();
    }
  }
  useEffect(() => {
    setStatus("");
    return stop;
  }, [text, locale, blocked]);
  function play() {
    if (current.current) {
      stop();
      setStatus("");
      return;
    }
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) {
      setStatus("error");
      return;
    }
    const msg = new SpeechSynthesisUtterance(text);
    msg.lang = locale + "-IN";
    const voices = synth.getVoices();
    const voice =
      voices.find((v) => v.lang === msg.lang) ||
      voices.find((v) => v.lang.split(/[-_]/)[0] === locale);
    if (voices.length && !voice) {
      setStatus("error");
      return;
    }
    if (voice) msg.voice = voice;
    current.current = msg;
    function finish(next) {
      if (current.current === msg) {
        current.current = null;
        setStatus(next);
      }
    }
    msg.onend = () => finish("");
    msg.onerror = () => finish("error");
    setStatus("playing");
    synth.speak(msg);
  }
  return (
    <div>
      <button type="button" disabled={blocked} onClick={play}>
        {status === "playing" ? t("Stop") : t("Listen to forecast")}
      </button>
      {status === "error" && (
        <p role="status">{t("Voice unavailable in this language.")}</p>
      )}
    </div>
  );
}
const unit = (n, u) => (Number.isFinite(n) ? n + u : "—");

export default function FarmForecast({ weather, plan, voice }) {
  const { t, locale } = useLanguage();
  const { now, today, plots } = plan;
  const [selected, setSelected] = useState(null);
  const week = weather?.outlook;
  const days = useMemo(() => splitDays(week, now), [week, now]);
  const day = days.find((d) => d.time === selected) || days[0];
  const title = t("7-day forecast");
  const local = day && !weather.fallback && !/^unknown/i.test(weather.location);
  const zone = day ? week.zone : "UTC";
  const format = (stamp, options) =>
    new Date(stamp * 1000).toLocaleString(locale, {
      timeZone: zone,
      ...options,
    });
  const date = (stamp) =>
    format(stamp, { weekday: "short", day: "numeric", month: "short" });
  const clock = (stamp) =>
    format(stamp, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const span = (pair) => (pair ? pair.map(clock).join(" – ") : "—");
  const labels = {
    storm: t("Thunderstorm"),
    rain: t("Heavy rain"),
    wind: t("Strong wind"),
    heat: t("Extreme heat"),
    frost: t("Frost risk"),
  };
  const alerts = local
    ? warnings(
        days.flatMap((d) => d.hours),
        now,
      ).map(
        ([key, time]) =>
          labels[key] +
          " · " +
          date(time - 1) +
          " " +
          span([time - 3600, time]),
      )
    : [];
  const next = localForecast(weather, now);
  const care =
    local && next && !next.stale
      ? next.chance >= 60
        ? t(
            "Rain is likely within three hours. Check soil moisture before watering.",
          )
        : t("Water only if the soil needs it.")
      : "";
  const due = [
    ...new Set(
      (plots || [])
        .filter((p) => p.next_due <= today)
        .map((p) => plants.find((x) => x.id === p.crop)?.name)
        .filter(Boolean),
    ),
  ].map(t);
  const wind = t("Wind"),
    humidity = t("Humidity"),
    rain = t("Rain chance");
  const current = day
    ? [
        t(weather.location),
        t(weather.condition),
        unit(weather.temperature, "°C"),
        humidity + " " + unit(weather.humidity, "%"),
        wind + " " + unit(weather.wind_speed, " " + t("km/h")),
      ]
    : [];
  const summary = local
    ? [
        ...current,
        ...alerts,
        care && due.join(", "),
        care,
        date(day.time),
        unit(day.low, "°C") + " – " + unit(day.high, "°C"),
        rain + " " + unit(day.chance, "%"),
      ]
        .filter(Boolean)
        .join(". ")
    : "";
  return (
    <section
      id="farm-weather"
      data-day={local ? new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(day.time * 1000) : undefined}
      data-low-c={local ? day.low : undefined}
      data-high-c={local ? day.high : undefined}
      data-rain-percent={local ? day.chance : undefined}
      className="farm-weather"
      aria-labelledby="weather-title"
      tabIndex={-1}
    >
      <div className="forecast-top">
        <div>
          <h2 id="weather-title">{title}</h2>
          {weather && (
            <p>
              {t(weather.location)}{" "}
              {weather.fallback && " · " + t("Example location only")}
            </p>
          )}
        </div>
        {local && (
          <Listen
            text={summary}
            locale={locale}
            blocked={voice.live || voice.listening || voice.replying}
          />
        )}
      </div>
      {!day ? (
        <p role="status">
          {weather === undefined
            ? t("Loading...")
            : week && !fresh(week.time, now)
              ? t("Forecast out of date. Only scheduled checks are shown.")
              : t(
                  "Local forecast unavailable. Only scheduled checks are shown.",
                )}
        </p>
      ) : (
        <>
          <div className="forecast-current">
            <WeatherIcon condition={weather.condition} />
            {current.slice(1).join(" · ")}
          </div>
          <p>
            {t("Forecast time")} · {date(week.time)} {clock(week.time)} · {zone}
          </p>
          {alerts.length > 0 && (
            <aside role="status">
              <strong>{t("Forecast risks · next 24 hours")}</strong>
              {alerts.map((a) => (
                <div key={a}>{a}</div>
              ))}
            </aside>
          )}
          {care && (
            <p className="forecast-care">
              {due.length > 0 && <strong>{due.join(", ")} · </strong>}
              {care}
            </p>
          )}
          <div className="forecast-days">
            {days.map((d) => (
              <button
                type="button"
                key={d.time}
                aria-pressed={d === day}
                onClick={() => setSelected(d.time)}
              >
                {date(d.time)}
                <strong>
                  {unit(d.high, "°")} / {unit(d.low, "°")}
                </strong>
                <span>
                  {rain} {unit(d.chance, "%")}
                </span>
                {unit(d.mm, " mm")}
              </button>
            ))}
          </div>
          {local && (
            <div className="forecast-work" aria-live="polite">
              <div>
                {t("Spray planning")}
                <strong>{span(interval(day.hours, day, now, "spray"))}</strong>
              </div>
              <div>
                {t("Harvest planning")}
                <strong>
                  {span(interval(day.hours, day, now, "harvest"))}
                </strong>
              </div>
              <p>
                {t(
                  "Estimates only. Check crop readiness, wind and the product label before field work.",
                )}
              </p>
            </div>
          )}
          <details>
            <summary>
              {t("Hourly forecast")} · {date(day.time)}
            </summary>
            <div className="forecast-scroll" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    {[
                      t("Forecast time"),
                      "°C",
                      rain,
                      "mm",
                      humidity,
                      wind + " · " + t("km/h"),
                    ].map((label) => (
                      <th key={label}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {day.hours.map((h) => (
                    <tr key={h.time}>
                      <th scope="row">{span([h.time - 3600, h.time])}</th>
                      <td>{unit(h.temp, "°")}</td>
                      <td>{unit(h.chance, "%")}</td>
                      <td>{unit(h.mm, "")}</td>
                      <td>{unit(h.humidity, "%")}</td>
                      <td>{unit(h.wind, "")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
      <footer>
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo ↗
        </a>
        <a href="https://mausam.imd.gov.in/" target="_blank" rel="noreferrer">
          {t("Official warnings")} · IMD ↗
        </a>
      </footer>
    </section>
  );
}
