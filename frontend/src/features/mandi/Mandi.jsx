import { useState } from "react";
import { getJson } from "@/lib/api";
import { useLanguage } from "@/i18n/Language";

const namePattern = String.raw`[A-Za-z][A-Za-z .\(\)&,'\/\-]{0,59}`;
const empty = { price: "", fees: "0" };
export default function Mandi() {
  const { locale, t } = useLanguage();
  const [amount, setAmount] = useState("100");
  const [quotes, setQuotes] = useState([empty, empty]);
  const [result, setResult] = useState(null);
  const currency = new Intl.NumberFormat(locale + "-IN", {
    style: "currency",
    currency: "INR",
  });
  const money = (value) =>
    value === null ? "—" : currency.format(value / 100);
  const net = quotes.map(({ price, fees }) => {
    const paise = Math.round(
      Number(price) * Number(amount) - Number(fees) * 100,
    );
    return Number.isSafeInteger(paise) &&
      Number(amount) > 0 &&
      Number(price) > 0 &&
      fees !== "" &&
      Number(fees) >= 0
      ? paise
      : null;
  });
  const [a, b] = quotes.map((q) => q.source);
  const mismatch =
    a &&
    b &&
    ["crop", "date", "grade", "variety"].some(
      (k) => !a[k] || a[k].toLowerCase() !== b[k].toLowerCase(),
    );
  function change(i, patch) {
    setQuotes((prev) => prev.map((q, j) => (i === j ? { ...q, ...patch } : q)));
  }
  async function search(e) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const params = new URLSearchParams({
      crop: fields.get("crop").trim(),
      state: fields.get("state").trim(),
    });
    setResult("Checking prices…");
    try {
      const data = await getJson(
        "/mandi?" + params,
        AbortSignal.timeout(15000),
      );
      setResult({
        ...data,
        crop: params.get("crop"),
        state: params.get("state"),
      });
    } catch {
      setResult("Live prices unavailable. Enter local quotes below.");
    }
  }
  const busy = result === "Checking prices…";
  function number(label, value, onChange, min = 0) {
    return (
      <label>
        {t(label)}
        <input
          type="number"
          inputMode="decimal"
          min={min}
          step="0.01"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    );
  }
  return (
    <section id="mandi" className="farm-tool">
      <h2>{t("Compare mandi prices")}</h2>
      <p>{t("Enter local quotes or use a reported price.")}</p>
      <form onSubmit={search} onChange={() => setResult(null)}>
        <fieldset disabled={busy}>
          <legend>{t("Crop and state in English")}</legend>
          <label>
            {t("Crop name")}
            <input
              name="crop"
              placeholder="Rice"
              pattern={namePattern}
              required
              maxLength={60}
            />
          </label>
          <label>
            {t("State")}
            <input
              name="state"
              placeholder="West Bengal"
              pattern={namePattern}
              required
              maxLength={60}
            />
          </label>
          <button>{t("Find prices")}</button>
        </fieldset>
      </form>
      <a
        href="https://data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi"
        target="_blank"
        rel="noreferrer"
      >
        {t("Government price reports")} ↗
      </a>
      <div role="status">
        {typeof result === "string"
          ? t(result)
          : result?.rows.length === 0
            ? t("No matching reports in the last seven days.")
            : ""}{" "}
        {result?.limited && t("Showing a limited sample.")}
      </div>
      {result?.rows?.length > 0 && (
        <div className="mandi-reports">
          {result.rows.map((r, i) => (
            <article key={i}>
              <strong>
                {r.market} · {r.district}
              </strong>
              <span>
                {t("Variety")}: {r.variety || "—"} · {t("Grade")}:{" "}
                {r.grade || "—"}
              </span>
              <span>
                {t("Report date")}: {r.date}
              </span>
              <b>
                {t("Typical price")}: {currency.format(r.price)} / 100 kg
              </b>
              <div>
                {["A", "B"].map((letter, j) => (
                  <button
                    key={letter}
                    onClick={() =>
                      change(j, {
                        price: String(r.price),
                        source: {
                          ...r,
                          crop: result.crop,
                          state: result.state,
                        },
                      })
                    }
                  >
                    {t("Use price")} {letter}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
      <p>
        {t(
          "Compare the same crop, variety, grade and date. Confirm prices before travelling.",
        )}
      </p>
      {number("Quantity in kg", amount, setAmount, 0.01)}
      <div className="mandi-pair">
        {quotes.map(({ price, fees, source }, i) => (
          <article key={i}>
            <h3>
              {t("Market")} {i ? "B" : "A"}
            </h3>
            {source && (
              <small>
                {source.crop} · {source.state} · {source.market} ·{" "}
                {source.district} · {source.variety} · {source.grade} ·{" "}
                {source.date}
              </small>
            )}
            {number(
              "Price per 100 kg",
              price,
              (v) => change(i, { price: v, source: null }),
              0.01,
            )}
            {number("Total transport and fees", fees, (v) =>
              change(i, { fees: v }),
            )}
            <strong>
              {t("Estimated proceeds")}: {money(net[i])}
            </strong>
          </article>
        ))}
      </div>
      <output>
        {mismatch ? (
          t(
            "Compare the same crop, variety, grade and date. Confirm prices before travelling.",
          )
        ) : (
          <>
            {t("Difference")}:{" "}
            {net.includes(null) ? "—" : money(Math.abs(net[0] - net[1]))}{" "}
            {!net.includes(null) &&
              net[0] !== net[1] &&
              " · " + t("Market") + (net[0] > net[1] ? " A ↑" : " B ↑")}
          </>
        )}
      </output>
    </section>
  );
}
