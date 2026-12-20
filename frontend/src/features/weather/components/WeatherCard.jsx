import { useLanguage } from "@/i18n/Language";
import WeatherIcon from "./WeatherIcon";
import { fresh } from "../outlook";
export default function WeatherCard({ open, data: weather, now, close }) {
  const { t } = useLanguage();
  const valid = fresh(weather?.forecast?.time, now);
  const chance = valid
    ? weather.forecast.hours?.find(
        (h) => h.time > now / 1000 && h.time <= now / 1000 + 3600,
      )?.chance
    : null;
  return (
    <div className="weather-card" id="weatherCard" hidden={!open}>
      {valid ? (
        <>
          <div className="weather-card-top">
            <div>
              <p className="weather-loc">
                {t(weather.location) +
                  (weather.fallback ? " · " + t("Example location only") : "")}
              </p>
              <p className="weather-temp">
                {weather.temperature + "°C "}
                <span>{t(weather.condition)}</span>
              </p>
            </div>
            <WeatherIcon condition={weather.condition} />
          </div>
          <div className="weather-grid">
            <div>
              <span>{t("Humidity")}</span>
              <strong>{weather.humidity + "%"}</strong>
            </div>
            <div>
              <span>{t("Rain chance")}</span>
              <strong>{Number.isFinite(chance) ? chance + "%" : "—"}</strong>
            </div>
            <div>
              <span>{t("Wind")}</span>
              <strong>{weather.wind_speed + " " + t("km/h")}</strong>
            </div>
            <div>
              <a href="#farm-weather" onClick={close}>
                {t("7-day forecast")} ↗
              </a>
            </div>
          </div>
        </>
      ) : (
        <p>
          {weather === undefined
            ? t("Loading...")
            : t("Local forecast unavailable. Only scheduled checks are shown.")}
        </p>
      )}
    </div>
  );
}
