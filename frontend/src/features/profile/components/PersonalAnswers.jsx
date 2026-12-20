import { useEffect, useState } from "react";
import { useLanguage } from "@/i18n/Language";
import { choices, choose, onPersonalChange, personalContext } from "../services/personal";

export default function PersonalAnswers({id}) {
  const { t, locale } = useLanguage();
  const [enabled, setEnabled] = useState(() => choices(id));
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("");
  useEffect(() => {
    let active = true;
    const stop = onPersonalChange(id, () => setEnabled(choices(id)));
    personalContext(id, true).then(value => {
      if (active) setData(value || {});
    }).catch(() => { if (active) setData({}); });
    return () => { active = false; stop(); };
  }, [id]);
  function toggle(source) {
    try {
      choose(id, source, !enabled[source]);
      setStatus("Changes saved");
    } catch { setStatus("Please try again."); }
  }
  const region = ["district","state","occupation"];
  return (
    <fieldset className="farm-facts personal-answers">
      <legend>{t("Personalized recommendations")}</legend>
      <p>{t("Share selected details with Gemini for chat and files on this device.")}</p>
      <label className="farm-opt">
        <input type="checkbox" checked={enabled.region} onChange={() => toggle("region")} />
        {region.map(field => t(field[0].toUpperCase() + field.slice(1))).join(" · ")}
      </label>
      <p>{data ? region.map(k => data[k]).filter(Boolean).map(v => t(v)).join(" · ") || t("Unavailable") : t("Loading...")}</p>
      <label className="farm-opt">
        <input type="checkbox" checked={enabled.plan} onChange={() => toggle("plan")} />
        {t("Daily farm plan")} · {t("Crop calendar")}
      </label>
      {!data?.checks ? <p>{t(data ? "Unavailable" : "Loading...")}</p> :
        !data.checks.length ? <p>{t("Add a crop to see your first task.")}</p> :
        <ul>{data.checks.map(({crop,next_due}, i) =>
          <li key={i}><bdi>{crop}</bdi> · {new Date(next_due+"T00:00:00Z").toLocaleDateString(locale,{timeZone:"UTC",dateStyle:"medium"})}</li>
        )}{data.more && <li>…</li>}</ul>}
      <small role="status">{status && t(status)}</small>
    </fieldset>
  );
}
