import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/i18n/Language";
import { plants } from "../../home-farming/plants";
import { actions, preview } from "../services/planActions";
import "./PlanReview.css";

export default function PlanReview({ initial, plan, close }) {
  const { t } = useLanguage();
  const dialog = useRef(null);
  const lock = useRef(false);
  const [action, setAction] = useState(initial);
  const [selection, select] = useState(null);
  const [stage, setStage] = useState("review");
  const { plots, today, busy, error } = plan;
  const eligible = (plots || []).filter(row => preview(row, action, today));
  const plot = selection?.plot;
  const effect = preview(plot, action, selection?.day);
  const stale = plot && (selection.day !== today || !eligible.some(row =>
    ["id", "label", "crop", "next_due", "interval_days", "remind"].every(key => row[key] === plot[key])));
  const saving = stage === "saving";
  const saved = stage === "saved";
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  function describe(row) {
    const plant = plants.find(p => p.id === row.crop);
    return [row.label, plant ? t(plant.name) : row.crop, row.next_due].join(" · ");
  }
  async function confirm() {
    if (lock.current || busy || !effect || stale || stage !== "review") return;
    lock.current = true;
    setStage("saving");
    const ok = await plan.change(effect.remind === undefined ? action : "remind", plot, selection.day);
    setStage(ok ? "saved" : "failed");
  }
  return (
    <dialog className="plan-review" ref={dialog} aria-labelledby="review-title"
      onCancel={event => { event.preventDefault(); if (!saving) close(); }}>
      <h2 id="review-title">{t("Farm actions")}</h2>
      {saved ? (
        <p role="status">{t("Saved ✓")} · {t(actions[action])} · {plot.label}</p>
      ) : (
        <fieldset disabled={stage !== "review" || busy}>
          <label>{t("Daily farm plan")}
            <select value={action} onChange={e => {setAction(e.target.value); select(null);}}>
              <option value="choose" disabled>{t("Select an option")}</option>
              {Object.entries(actions).map(([key, label]) =>
                <option key={key} value={key}>{t(label)}</option>)}
            </select>
          </label>
          {action !== "choose" && (eligible.length ? (
            <label>{t("Plot or pot name")}
              <select value={stale ? "" : plot?.id || ""} onChange={e => {
                select({ plot: eligible.find(row => String(row.id) === e.target.value), day: today });
              }}>
                <option value="" disabled>{t("Select")}</option>
                {eligible.map(row => <option key={row.id} value={row.id}>{describe(row)}</option>)}
              </select>
            </label>
          ) : <p role="status">{t(!plots ? error || "…" : !plots.length
            ? "Add a crop to see your first task." : "No matching plots")}</p>)}
        </fieldset>
      )}
      {stage === "failed" || (!saved && stale) ? (
        <p role="alert">{t(error || "This planting has changed. Please try again.")}</p>
      ) : effect && (
        <div className="plan-effect" aria-live="polite">
          <strong>{t(actions[action])}</strong>
          <p>{describe(plot)}</p>
          {effect.next_due && <p>{t("Next check")} → {effect.next_due}</p>}
        </div>
      )}
      <div className="plan-buttons">
        <button type="button" disabled={saving} onClick={close}>{t(saved ? "Done" : "Cancel")}</button>
        {!saved && <button type="button" className="plan-confirm"
          disabled={!effect || stale || busy || stage !== "review"} onClick={confirm}>
          {saving ? "…" : t("Confirm change")}
        </button>}
      </div>
    </dialog>
  );
}
