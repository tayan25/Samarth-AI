import { useEffect, useState, useRef, useCallback } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLanguage } from "@/i18n/Language";
import { supabase } from "@/lib/supabase";
import { farmDay } from "@/features/daily-plan/plan";
import { programs, labels, due, suggestedProgram } from "./programs";
import "./applications.css";

const table = "application_checklists";
export default function Applications({ messages, fallback, onUpdate }) {
  const user = useAuth();
  if (!user) return null;
  return (
    <Tracker
      key={user.id}
      owner={user.id}
      onUpdate={onUpdate}
      chat={!!messages}
      suggestion={suggestedProgram(messages || [], fallback)}
    />
  );
}
function Tracker({ owner, chat, suggestion, onUpdate }) {
  const { t } = useLanguage();
  const names = labels(t);
  const [rows, setRows] = useState([]);
  const [selected, select] = useState("");
  const [status, setStatus] = useState("loading");
  const [today, setToday] = useState(farmDay);
  const token = useRef(0);
  const load = useCallback(async () => {
    const n = ++token.current;
    setStatus("loading");
    try {
      const { data, error } = await supabase
        .from(table)
        .select("*")
        .eq("user_id", owner);
      if (error || !Array.isArray(data)) throw Error();
      if (token.current === n) {
        setRows(data);
        onUpdate?.(data);
        setStatus("ready");
      }
    } catch {
      if (token.current === n) {
        setStatus("error");
        onUpdate?.(null);
      }
    }
  }, [owner, onUpdate]);
  useEffect(() => {
    if (selected || chat) return;
    load();
    function refresh() {
      if (!document.hidden) {
        setToday(farmDay());
        load();
      }
    }
    const timer = setInterval(() => setToday(farmDay()), 30000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [chat, selected, load]);
  function open(program) {
    select(program);
    load();
  }
  const reminders = due(rows, today);
  const title = t("Application checklist");
  const current = rows.find((r) => r.program === selected);
  return (
    <>
      {chat ? (
        <button
          type="button"
          className="checklist-open"
          onClick={() => open(suggestion)}
        >
          {title} ↗
        </button>
      ) : (
        <section className="application-strip" id="applications">
          <div>
            <h2>{title}</h2>
            <p>
              {t("Government schemes")} · {t("Farm loans")}
            </p>
          </div>
          <div className="application-list">
            {Object.keys(programs).map((key) => {
              const row = rows.find((r) => r.program === key);
              const alert = reminders.includes(row);
              return (
                <button
                  type="button"
                  className={alert ? "due" : ""}
                  key={key}
                  onClick={() => open(key)}
                >
                  {names[key]}
                  {row && (
                    <small>
                      {alert
                        ? t("Reminders") + " · " + row.remind_on
                        : names[row.stage]}{" "}
                      · {row.ready.length}/{programs[key].items.length}
                    </small>
                  )}
                </button>
              );
            })}
          </div>
          {status === "error" && (
            <button type="button" onClick={load}>
              {t("Please try again.")} {t("Retry")}
            </button>
          )}
        </section>
      )}
      {selected && (
        <Editor
          key={selected}
          owner={owner}
          program={selected}
          row={current}
          status={status}
          load={load}
          close={() => select("")}
          change={select}
        />
      )}
    </>
  );
}

function Editor({ owner, program, row, status, load, close, change }) {
  const { t } = useLanguage();
  const dialog = useRef(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog
      className="application-dialog"
      ref={dialog}
      onClose={close}
      aria-labelledby="application-title"
    >
      <div className="application-heading">
        <h2 id="application-title">{t("Application checklist")}</h2>
        <button
          type="button"
          onClick={() => dialog.current.close()}
          aria-label={t("Cancel")}
        >
          ×
        </button>
      </div>
      {status === "loading" ? (
        <p role="status">{t("Loading...")}</p>
      ) : (
        <Checklist
          unavailable={status === "error"}
          owner={owner}
          program={program}
          row={row}
          change={change}
          load={load}
          saved={saved}
          setSaved={setSaved}
          close={() => dialog.current.close()}
        />
      )}
    </dialog>
  );
}
function Checklist({
  unavailable,
  owner,
  program,
  row,
  change,
  load,
  close,
  saved,
  setSaved,
}) {
  const { t } = useLanguage();
  const names = labels(t);
  const { items, url, portal } = programs[program];
  const [ready, setReady] = useState(row?.ready || []);
  const [stage, setStage] = useState(row?.stage || "preparing");
  const [date, setDate] = useState(row?.remind_on || "");
  const [state, setState] = useState("");
  const busy = state === "saving";
  async function save(remove) {
    if (busy || unavailable) return;
    if (remove && !window.confirm(t("Delete checklist?"))) return;
    setState("saving");
    try {
      const values = {
        ready,
        stage,
        remind_on: stage === "closed" ? null : date || null,
      };
      const db = supabase.from(table);
      const query = row
        ? (remove
            ? db.delete()
            : db.update({ ...values, revision: crypto.randomUUID() })
          )
            .eq("user_id", owner)
            .eq("program", program)
            .eq("revision", row.revision)
        : db.insert({ ...values, program, user_id: owner });
      const { data, error } = await query.select("*");
      if (error?.code === "23505" || (!error && !data?.length)) {
        setState("stale");
        return;
      }
      if (error) throw error;
      if (remove) {
        close();
        return;
      }
      setSaved(true);
      load();
    } catch {
      setState("error");
    }
  }
  return (
    <form
      onChange={() => setSaved(false)}
      onSubmit={(e) => {
        e.preventDefault();
        save(false);
      }}
    >
      <fieldset disabled={busy}>
        <label>
          {t("Application checklist")}
          <select value={program} onChange={(e) => change(e.target.value)}>
            {Object.keys(programs).map((p) => (
              <option key={p} value={p}>
                {names[p]}
              </option>
            ))}
          </select>
        </label>
        {saved && <p role="status">{t("Saved ✓")}</p>}
        <p>
          {t(
            "Confirm requirements on the official portal. Samarth cannot submit or verify applications.",
          )}
        </p>
        <a href={url} target="_blank" rel="noopener noreferrer">
          {t("Official portal")} · {portal} ↗
        </a>
        {unavailable ? (
          <>
            <h3>{t("Required documents")}</h3>
            <ul>
              {items.map((item) => (
                <li className="application-check" key={item}>
                  • {names[item]}
                </li>
              ))}
            </ul>
            <p role="alert">
              {t("My progress")} · {t("Please try again.")}
            </p>
            <button type="button" onClick={load}>
              {t("Retry")}
            </button>
          </>
        ) : (
          <>
            <h3 aria-live="polite">
              {t("Still needed")} ·{" "}
              {items.filter((i) => !ready.includes(i)).length}
            </h3>
            {items.map((item) => (
              <label key={item} className="application-check">
                <input
                  type="checkbox"
                  checked={ready.includes(item)}
                  onChange={(e) =>
                    setReady(
                      e.target.checked
                        ? [...ready, item]
                        : ready.filter((k) => k !== item),
                    )
                  }
                />
                {names[item]}
              </label>
            ))}
            <label>
              {t("My progress")}
              <select value={stage} onChange={(e) => setStage(e.target.value)}>
                {["preparing", "submitted", "closed"].map((s) => (
                  <option key={s} value={s}>
                    {names[s]}
                  </option>
                ))}
              </select>
            </label>
            {stage !== "closed" && (
              <label>
                {t("Dashboard reminder (optional)")}
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min={
                    row?.remind_on && row.remind_on < farmDay()
                      ? row.remind_on
                      : farmDay()
                  }
                  max="9999-12-31"
                />
              </label>
            )}
            <div className="application-buttons">
              <button type="submit">
                {busy ? t("Loading...") : t("Save changes")}
              </button>
              {row && (
                <button type="button" onClick={() => save(true)}>
                  {t("Delete")}
                </button>
              )}
            </div>
            {state === "error" && <p role="alert">{t("Please try again.")}</p>}
            {state === "stale" && (
              <button type="button" onClick={load}>
                {t("Please try again.")} {t("Retry")}
              </button>
            )}
          </>
        )}
      </fieldset>
    </form>
  );
}
