import { LanguagePicker, useLanguage } from "@/i18n/Language";
import MainLayout from "@/layouts/MainLayout";
import css from "./WeatherTestPage.css?raw";
import { useDiagnostics } from "../hooks/useDiagnostics";
import Results from "../components/Results";
export default function WeatherTestPage() {
  const { t } = useLanguage();
  const { run, results } = useDiagnostics();
  return (
    <MainLayout title="Weather API Test" css={css} standalone>
      <div className="standalone-language">
        <LanguagePicker />
      </div>
      <main className="diagnostics">
        <h1>{t("Weather API Debug Test")}</h1>
        <div className="test-box">
          <h2>{t("1. Test Backend Connection")}</h2>
          <button onClick={() => run("testHealth")}>
            {t("Test Health Endpoint")}
          </button>
          <div id="healthResult">
            <Results entries={results.healthResult} />
          </div>
        </div>
        <div className="test-box">
          <h2>{t("2. Test Weather Endpoint")}</h2>
          <button onClick={() => run("testWeather")}>
            {t("Fetch Weather (Kolkata)")}
          </button>
          <div id="weatherResult">
            <Results entries={results.weatherResult} />
          </div>
        </div>
        <div className="test-box">
          <h2>{t("3. Browser Geolocation")}</h2>
          <button onClick={() => run("testGeolocation")}>
            {t("Get Device Location")}
          </button>
          <div id="geoResult">
            <Results entries={results.geoResult} />
          </div>
        </div>
        <div className="test-box">
          <h2>{t("4. Full Weather Test")}</h2>
          <button onClick={() => run("fullWeatherTest")}>
            {t("Run Full Test")}
          </button>
          <div id="fullResult">
            <Results entries={results.fullResult} />
          </div>
        </div>
      </main>
    </MainLayout>
  );
}
