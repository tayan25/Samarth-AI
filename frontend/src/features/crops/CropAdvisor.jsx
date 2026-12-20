import { useState, useEffect, useRef } from "react";
import { useLanguage } from "@/i18n/Language";
import { apiUrl } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import "./crops.css";

const inputs = [
  ["location", "District and state"],
  ["climate", "Local climate"],
  ["soil", "Soil type"],
  ["water", "Water availability"],
  ["season", "Growing season"],
  ["demand", "Local buyer demand or unknown"],
];
function Results({ crops }) {
  const { t, locale } = useLanguage();
  if (!crops.length)
    return (
      <p role="status">
        {t(
          "No suitable crop within this budget. Check your inputs with a local agricultural expert.",
        )}
      </p>
    );
  const number = new Intl.NumberFormat(locale + "-IN", {
    maximumFractionDigits: 2,
  });
  const money = new Intl.NumberFormat(locale + "-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  const metrics = [
    ["days", "Days to first harvest", number],
    ["kg", "Expected harvest in kg", number],
    ["price", "Selling price per kg", money],
    ["cost", "Cultivation cost", money],
    ["profit", "Estimated profit or loss", money],
  ];
  return (
    <div aria-live="polite">
      <p>
        {t(
          "AI estimates for your whole plot. Prices and demand are not live. Actual returns may fall outside these ranges, including a loss.",
        )}
      </p>
      <div className="crop-grid">
        {crops.map((c) => (
          <article key={c.name}>
            <h3>{c.name}</h3>
            <div>{c.fit}</div>
            <dl>
              {metrics.map(([key, label, fmt]) => (
                <div key={key}>
                  <dt>{t(label)}</dt>
                  <dd>{c[key].map((v) => fmt.format(v)).join(" – ")}</dd>
                </div>
              ))}
            </dl>
            {c.over && (
              <strong className="crop-warning">
                {t("Upper cost exceeds budget")}
              </strong>
            )}
            <div>{c.risk}</div>
          </article>
        ))}
      </div>
      <p>
        {t(
          "Sales minus cultivation costs. Check local costs and buyers before investing.",
        )}
      </p>
      <div className="crop-links">
        <a href="#mandi">{t("Compare mandi prices")}</a>
        <a
          href="https://desagri.gov.in/document-report/cost-of-cultivation-production-related-data/"
          target="_blank"
          rel="noreferrer"
        >
          {t("Check official cultivation costs")} ↗
        </a>
      </div>
    </div>
  );
}

export default function CropAdvisor() {
  const { locale, t } = useLanguage();
  const [status, setStatus] = useState(null);
  const request = useRef(null);
  useEffect(
    () => () => {
      request.current?.abort();
    },
    [locale],
  );
  const active = status?.locale === locale ? status : null;
  const busy = active?.loading;
  async function submit(event) {
    event.preventDefault();
    const details = Object.fromEntries(new FormData(event.currentTarget));
    const controller = new AbortController();
    request.current = controller;
    setStatus({ locale, loading: true });
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) throw Error();
      const response = await fetch(apiUrl + "/crops/recommend", {
        method: "POST",
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(55000),
        ]),
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token,
        },
        body: JSON.stringify({
          ...details,
          acres: Number(details.acres),
          budget: Number(details.budget),
          locale,
        }),
      });
      if (!response.ok) throw Error();
      const { crops } = await response.json();
      if (!Array.isArray(crops)) throw Error();
      if (!controller.signal.aborted) setStatus({ locale, crops });
    } catch {
      if (!controller.signal.aborted) setStatus({ locale, error: true });
    } finally {
      if (controller.signal.aborted && request.current === controller)
        setStatus(null);
    }
  }
  return (
    <section id="crop-advisor" className="farm-tool">
      <h2>{t("AI crop recommendations")}</h2>
      <form onSubmit={submit} onChange={() => setStatus(null)}>
        <fieldset disabled={busy}>
          <legend>{t("Compare crops for your plot")}</legend>
          <div className="crop-grid">
            {inputs.map(([name, label]) => (
              <label key={name}>
                {t(label)}
                <input
                  name={name}
                  required
                  maxLength={120}
                  pattern={".*\\S.*"}
                />
              </label>
            ))}
            <label>
              {t("Land in acres")}
              <input
                name="acres"
                type="number"
                min="0.01"
                max="10000"
                step="0.01"
                required
              />
            </label>
            <label>
              {t("Total budget in rupees")}
              <input
                name="budget"
                type="number"
                min="1"
                max="1000000000"
                required
              />
            </label>
          </div>
        </fieldset>
        <p>
          {t(
            "Send these details to Gemini for this estimate. Leave out personal information.",
          )}
        </p>
        <button disabled={busy}>
          {t(busy ? "Comparing crops…" : "Suggest crops")}
        </button>
      </form>
      {active?.error && (
        <p role="alert">{t("Could not compare crops. Please try again.")}</p>
      )}
      {active?.crops && <Results crops={active.crops} />}
    </section>
  );
}
