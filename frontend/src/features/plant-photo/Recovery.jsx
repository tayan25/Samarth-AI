import { useState, useEffect } from "react";
import { useLanguage } from "@/i18n/Language";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { cases } from "./recovery";

const levels = ["No visible damage", "Mild", "Moderate", "Severe"];
const base = "https://extension.umn.edu/";
export function Care({ finding }) {
  const { t } = useLanguage();
  const pests = finding === "pests";
  if (!["water", "spots", "pests", "healthy"].includes(finding)) return null;
  const link = pests
    ? "garden-and-home/yard-and-garden/yard-and-garden-insects/aphids"
    : "agriculture/specialty-crops/vegetable-farming/preventing-plant-diseases-on-farms";
  return (
    <div>
      <p>
        {t("Care guidance")} ·{" "}
        {t(
          pests
            ? "Inspect stems and both sides of leaves for insects. Check again regularly."
            : "When watering, direct water toward the roots and avoid splashing leaves.",
        )}
      </p>
      <a target="_blank" rel="noreferrer" href={base + link}>
        {t("University extension guide")} ↗
      </a>
    </div>
  );
}

export function Experts() {
  const { t } = useLanguage();
  const [district, set] = useState("");
  return (
    <div className="plant-experts">
      <h3>{t("Find a nearby agricultural expert")}</h3>
      <a href="tel:18001801551">
        {t("Call the Kisan Call Centre")} · 1800 180 1551
      </a>
      <label>
        {t("District")}
        <input
          value={district}
          maxLength={90}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <a
        target="_blank"
        rel="noreferrer"
        href={
          "https://www.google.com/maps/search/?api=1&query=" +
          encodeURIComponent(
            "Krishi Vigyan Kendra " +
              (district.trim() ? district.trim() + ", India" : "near me"),
          )
        }
      >
        {t("Search for a Krishi Vigyan Kendra on Google Maps")} ↗
      </a>
    </div>
  );
}

export function Journal({ results, finding, crop, symptoms }) {
  const owner = useAuth()?.id;
  const { t, locale } = useLanguage();
  const [opened, expand] = useState(false);
  const [rows, setRows] = useState(null);
  const [error, fail] = useState(false);
  const [busy, lock] = useState(false);
  const [version, reload] = useState(0);
  const [saved, mark] = useState(null);
  const [plant, setPlant] = useState("");
  const [rating, setRating] = useState("");
  const active = opened || !!finding;
  useEffect(() => {
    if (!active || !owner) return;
    let live = true;
    async function load() {
      const list = [];
      for (;;) {
        const { data, error, count } = await supabase
          .from("plant_observations")
          .select("*", { count: "exact" })
          .eq("user_id", owner)
          .order("observed_at", { ascending: false })
          .order("id")
          .range(list.length, list.length + 249);
        if (!live) return;
        if (error || !Array.isArray(data) || !Number.isInteger(count))
          throw Error();
        list.push(...data);
        if (
          list.length === count &&
          new Set(list.map((r) => r.id)).size === count
        )
          break;
        if (!data.length || list.length >= count) throw Error();
      }
      setRows(list);
    }
    setRows(null);
    load().catch(() => {
      if (live) fail(true);
    });
    return () => {
      live = false;
    };
  }, [owner, active, version]);
  async function change(id) {
    if (
      busy ||
      !owner ||
      (id && !window.confirm(t("Delete this observation?")))
    )
      return;
    lock(true);
    fail(false);
    try {
      const table = supabase.from("plant_observations");
      const query = id
        ? table.delete().eq("user_id", owner).eq("id", id)
        : table.insert({
            user_id: owner,
            crop,
            plant: plant.trim(),
            symptoms,
            finding,
            damage: Number(rating),
          });
      const { data, error } = await query.select("id");
      if (error || data?.length !== 1) throw Error();
      if (!id) {
        mark(data[0].id);
        setRating("");
        expand(true);
      } else if (id === saved) mark(null);
      reload((v) => v + 1);
    } catch {
      fail(true);
    } finally {
      lock(false);
    }
  }
  if (!owner) return null;
  const format = new Intl.DateTimeFormat(locale + "-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
  return (
    <div className="plant-journal">
      {finding &&
        (saved ? (
          <p role="status">{t("Observation saved")}</p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              change();
            }}
          >
            <h3>{t("Recovery journal")}</h3>
            <p>{t("Use the same crop and label for each follow-up.")}</p>
            <label>
              {t("Plant or plot label")}
              <input
                required
                list="prior-plants"
                maxLength={60}
                value={plant}
                onChange={(e) => setPlant(e.target.value)}
              />
            </label>
            <datalist id="prior-plants">
              {[
                ...new Set(
                  (rows || [])
                    .filter((r) => r.crop.toLowerCase() === crop.toLowerCase())
                    .map((r) => r.plant),
                ),
              ].map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
            <label>
              {t("Visible damage")}
              <select
                required
                value={rating}
                onChange={(e) => setRating(e.target.value)}
              >
                <option value="">{t("Select a rating")}</option>
                {levels.map((level, i) => (
                  <option key={level} value={i}>
                    {t(level)}
                  </option>
                ))}
              </select>
            </label>
            <p>
              {t(
                "Save the label, crop, symptoms, rating and finding privately in my account.",
              )}
            </p>
            <button disabled={busy || !plant.trim() || !rating}>
              {t("Save observation")}
            </button>
          </form>
        ))}
      {error && <p role="alert">{t("Please try again.")}</p>}
      <details open={opened} onToggle={(e) => expand(e.currentTarget.open)}>
        <summary>{t("Previous observations")}</summary>
        <p>
          {t(
            "Your ratings show changes over time. They cannot confirm a diagnosis or cure.",
          )}
        </p>
        {!rows && !error && t("Loading...")}
        {rows?.length === 0 && t("No observations yet.")}
        {cases(rows || []).map((group) => (
          <article key={group[0].id}>
            <h3>
              {group[0].plant} · {group[0].crop}
            </h3>
            {group[0].trend === "More damage reported" && (
              <strong>
                {t("Local expert review is recommended if damage increases.")}
              </strong>
            )}
            {group.map((r) => (
              <div className="plant-entry" key={r.id}>
                <time dateTime={r.observed_at}>
                  {format.format(new Date(r.observed_at))} IST
                </time>
                <p>
                  <b>
                    {t(levels[r.damage])} · {t(r.trend)}
                  </b>
                </p>
                <p>{r.symptoms}</p>
                <p>{results[r.finding]}</p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => change(r.id)}
                >
                  {t("Delete observation")}
                </button>
              </div>
            ))}
          </article>
        ))}
      </details>
    </div>
  );
}
