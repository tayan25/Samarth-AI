import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/i18n/Language";
import SavedChat from "./SavedChat";
import PersonalAnswers from "./PersonalAnswers";
import {
  preferences,
  savePreferences,
  exchanges,
  removeExchanges,
  watchFarm,
} from "../services/farmService";

const empty = {
  crops: "",
  area: "",
  irrigation: "",
  save_history: false,
  memory_enabled: false,
  facts: [],
};
const fields = [
  ["crops", "Crops", 160],
  ["area", "Land area and unit", 60],
  ["irrigation", "Irrigation method", 80],
];

export default function FarmPanel({ id }) {
  const { t, locale } = useLanguage();
  const [form, setForm] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState(null);
  const [count, setCount] = useState(5);
  const [refresh, setRefresh] = useState(0);
  const [failed, setFailed] = useState(false);
  const [selection, setSelection] = useState(null);
  const [revision, setRevision] = useState(0);
  useEffect(
    () =>
      watchFarm((type) => {
        if (type.startsWith("memory-")) return;
        if (type === "farm-settings") setRevision((n) => n + 1);
        else setRefresh((n) => n + 1);
        if (type !== "farm-history") setSelection(null);
      }),
    [],
  );
  useEffect(() => {
    const controller = new AbortController();
    preferences(id, controller.signal)
      .then((row) => {
        if (!controller.signal.aborted) setForm({ ...empty, ...row });
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("Please try again.");
      });
    return () => controller.abort();
  }, [id, revision]);
  useEffect(() => {
    let current = true;
    exchanges(id, count + 1)
      .then((rows) => {
        if (current) {
          setItems(rows);
          setFailed(false);
        }
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [id, count, refresh]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      await savePreferences(id, {
        ...form,
        facts: form.facts.map((s) => s.trim()).filter(Boolean),
      });
      setStatus("Changes saved");
    } catch {
      setStatus("Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(key) {
    if (
      !key &&
      !window.confirm(t("Delete all saved questions and answers permanently?"))
    )
      return;
    setBusy(true);
    try {
      await removeExchanges(id, key);
      setItems((old) => old.filter((row) => key && row.id !== key));
      setRefresh((n) => n + 1);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="profile-card farm-panel">
        <h2>{t("My farm")}</h2>
        <p>{t("Optional. Samarth uses these details in new conversations.")}</p>
        {form && (
          <form onSubmit={submit} onChange={() => setStatus("")}>
            <div className="farm-fields">
              {fields.map(([key, label, max]) => (
                <label key={key}>
                  {t(label)}
                  <input
                    maxLength={max}
                    value={form[key]}
                    disabled={busy}
                    onChange={(e) =>
                      setForm({ ...form, [key]: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
            <label className="farm-opt">
              <input
                type="checkbox"
                checked={form.save_history}
                disabled={busy}
                onChange={(e) =>
                  setForm({ ...form, save_history: e.target.checked })
                }
              />
              {t("Save future questions and answers to my account")}
            </label>
            <p>
              {t(
                "Only text is saved, including voice transcripts. Turning this off keeps previous entries.",
              )}
            </p>
            <fieldset className="farm-facts" disabled={busy}>
              <legend>{t("My memories")}</legend>
              <Link to="/memories">{t("Conversation memories")} →</Link>
              <label className="farm-opt">
                <input
                  type="checkbox"
                  checked={form.memory_enabled}
                  onChange={(e) =>
                    setForm({ ...form, memory_enabled: e.target.checked })
                  }
                />
                {t("Use saved facts in new conversations")}
              </label>
              <p>
                {t(
                  "Only save facts you want Samarth to remember. Deleting history does not delete these facts.",
                )}
              </p>
              {form.facts.map((fact, i) => (
                <div key={i}>
                  <input
                    aria-label={t("Saved fact") + " " + (i + 1)}
                    maxLength={160}
                    value={fact}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        facts: form.facts.map((s, j) =>
                          j === i ? e.target.value : s,
                        ),
                      })
                    }
                  />
                  <button
                    type="button"
                    className="forget"
                    onClick={() => {
                      setForm({
                        ...form,
                        facts: form.facts.filter((_, j) => j !== i),
                      });
                      setStatus("Save changes to apply edits.");
                    }}
                  >
                    {t("Forget")}
                  </button>
                </div>
              ))}
              {form.facts.length < 5 && (
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, facts: [...form.facts, ""] })
                  }
                >
                  {t("Add a fact")}
                </button>
              )}
            </fieldset>
            <button type="submit" disabled={busy}>
              {t("Save changes")}
            </button>
          </form>
        )}
        <div role="status">{t(status)}</div>
        <PersonalAnswers key={id} id={id} />
      </section>
      <section className="profile-card farm-panel">
        <h2>{t("Conversation history")}</h2>
        <button onClick={() => setSelection({ fresh: true, owner: id })}>
          {t("Start a fresh chat")}
        </button>
        {failed ? (
          <p role="alert">{t("Please try again.")}</p>
        ) : !items ? (
          <p>{t("Loading...")}</p>
        ) : !items.length ? (
          <p>{t("No saved conversations yet.")}</p>
        ) : (
          <>
            {items.slice(0, count).map((row) => (
              <details key={row.id}>
                <summary>
                  <time dateTime={row.created_at}>
                    {new Date(row.created_at).toLocaleString(locale)}
                  </time>
                  {row.question}
                </summary>
                <p dir="auto">{row.answer}</p>
                <button onClick={() => setSelection({ ...row, owner: id })}>
                  {t("Continue this conversation")}
                </button>
                <button
                  className="forget"
                  disabled={busy}
                  onClick={() => remove(row.id)}
                >
                  {t("Delete")}
                </button>
              </details>
            ))}
            {items.length > count && (
              <button onClick={() => setCount((n) => n + 5)}>
                {t("Show more")}
              </button>
            )}
            <button className="forget" disabled={busy} onClick={() => remove()}>
              {t("Delete all history")}
            </button>
          </>
        )}
      </section>
      {selection && (
        <section className="farm-panel">
          <SavedChat selection={selection} onClose={() => setSelection(null)} />
        </section>
      )}
    </>
  );
}
