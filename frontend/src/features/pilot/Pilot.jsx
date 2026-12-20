import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLanguage } from "@/i18n/Language";
import {
  activePilot,
  discardPilot,
  startPilot,
  pilotReport,
  tasks,
} from "./session";
import "./pilot.css";

export default function Pilot() {
  const [params] = useSearchParams();
  const { t, locale } = useLanguage();
  const [running, setRunning] = useState(() => Boolean(activePilot()));
  const [done, setDone] = useState(false);
  const [task, setTask] = useState(() => activePilot()?.task || "voice");
  if (!running && params.get("pilot") !== "1") return null;
  const labels = {
    voice: t("Ask Samarth"),
    plan: t("Home Farming"),
    checklist: t("Application checklist"),
    photo: t("Plant photo check"),
  };
  function submit(e) {
    e.preventDefault();
    if (!running) {
      startPilot(task);
      setRunning(true);
      return;
    }
    const data = new FormData(e.currentTarget);
    const rating = data.get("helpful");
    const report = pilotReport(
      locale,
      data.get("completed") === "yes",
      rating === null ? null : rating === "yes",
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(report)], { type: "application/json" }),
    );
    link.download = "samarth-pilot-" + report.id + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    discardPilot();
    setRunning(false);
    setDone(true);
  }
  return (
    <section className="pilot-panel wrap" id="pilot">
      <h2>{t("Pilot feedback")}</h2>
      <p>
        {t(
          "Optional. Download language, task, ratings and voice counts only. Nothing is sent automatically.",
        )}
      </p>
      {done ? (
        <p role="status">{t("Done")}</p>
      ) : (
        <form key={String(running)} onSubmit={submit}>
          {running ? (
            <>
              <h3>{labels[task]}</h3>
              {["completed", "helpful"].map((name) => (
                <fieldset key={name}>
                  <legend>
                    {name === "completed"
                      ? t("Did you complete the task?")
                      : t("Was the answer helpful?")}
                  </legend>
                  {["yes", "no"].map((value) => (
                    <label key={value}>
                      <input
                        required={name === "completed"}
                        type="radio"
                        name={name}
                        value={value}
                      />
                      {value === "yes" ? t("Yes") : t("No")}
                    </label>
                  ))}
                </fieldset>
              ))}
              <button type="submit">{t("Download feedback")}</button>
              <button
                type="button"
                onClick={() => {
                  discardPilot();
                  setRunning(false);
                }}
              >
                {t("Cancel")}
              </button>
            </>
          ) : (
            <>
              <select
                aria-label={t("Pilot feedback")}
                value={task}
                onChange={(e) => setTask(e.target.value)}
              >
                {tasks.map((k) => (
                  <option key={k} value={k}>
                    {labels[k]}
                  </option>
                ))}
              </select>
              <button type="submit">{t("Start pilot")}</button>
            </>
          )}
        </form>
      )}
    </section>
  );
}
