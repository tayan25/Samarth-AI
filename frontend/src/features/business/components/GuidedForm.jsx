import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useLanguage } from "@/i18n/Language";
import { forms, parseAnswer, applyDraft } from "../services/formDraft";
import "./GuidedForm.css";

export default function GuidedForm(props) {
  const user = useAuth();
  return <Session key={JSON.stringify([props.formId, user?.id])} {...props} />;
}

function Session({ formId, submit, children }) {
  const { t } = useLanguage();
  const fields = forms[formId];
  const [state, setState] = useState({ values: {}, revision: 0 });
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState(false);
  const form = useRef(null);
  const guide = useRef(null);
  const question = fields[draft?.step];
  function start() {
    const missing = fields.findIndex((f) => !state.values[f.id]?.trim());
    setDraft({
      formId,
      revision: state.revision,
      rows: [],
      step: missing < 0 ? 0 : missing,
      raw: "",
      source: "manual",
    });
    setError(false);
  }
  function jump(step) {
    setError(false);
    setDraft({
      ...draft,
      step,
      source: "manual",
      raw:
        draft.rows.find((r) => r.id === fields[step]?.id)?.value ||
        state.values[fields[step]?.id] ||
        "",
    });
  }
  function next(skip) {
    const value = parseAnswer(question, draft.raw, t);
    if (!skip && !value) {
      setError(true);
      return;
    }
    const rows = draft.rows.filter((r) => r.id !== question.id);
    if (!skip)
      rows.push({
        id: question.id,
        value,
        confirmed: true,
        source: draft.source,
        raw: draft.raw,
      });
    let step = draft.step + 1;
    while (step < fields.length && state.values[fields[step].id]?.trim())
      step++;
    setDraft({
      ...draft,
      rows,
      step: draft.editing ? fields.length : step,
      editing: false,
      raw: "",
      source: "manual",
    });
    setError(false);
  }
  useEffect(() => {
    function handle(event) {
      if (event.detail.formId !== formId) return;
      if (event.detail.start) {
        if (!draft) start();
      } else if (question) {
        setDraft({ ...draft, raw: event.detail.answer, source: "assistant" });
        setError(!parseAnswer(question, event.detail.answer, t));
      } else return;
      event.preventDefault();
      guide.current.scrollIntoView({ block: "center" });
    }
    window.addEventListener("samarth-form", handle);
    return () => window.removeEventListener("samarth-form", handle);
  });
  useEffect(() => {
    if (
      draft?.step !== undefined &&
      !form.current?.contains(document.activeElement)
    )
      guide.current.querySelector("h3")?.focus();
  }, [draft?.step]);
  function manual(id, value) {
    setState({
      revision: state.revision + 1,
      values: { ...state.values, [id]: value },
    });
    if (draft) {
      setDraft({
        ...draft,
        step: fields.length,
        editing: false,
        raw: "",
        rows: draft.rows.filter((r) => r.id !== id),
        revision: state.revision + 1,
        changed: true,
      });
    }
  }
  function apply() {
    const result = applyDraft(formId, state, draft);
    if (!result) return;
    setState(result);
    setDraft(null);
    requestAnimationFrame(() =>
      form.current?.querySelector(":invalid")?.focus(),
    );
  }
  const display = (f, v) => (v ? (f.options ? t(v) : v) : "—");
  const interpreted = question && parseAnswer(question, draft.raw, t);
  return (
    <>
      <section className="form-guide" ref={guide}>
        {!draft ? (
          <div className="fg-buttons">
            <button type="button" onClick={start}>
              {t("Help me fill this form")}
            </button>
            {state.undo && (
              <button
                type="button"
                onClick={() =>
                  setState({ values: state.undo, revision: state.revision + 1 })
                }
              >
                {t("Undo")}
              </button>
            )}
          </div>
        ) : (
          <>
            <h3 tabIndex={-1}>
              {question
                ? draft.step +
                  1 +
                  " / " +
                  fields.length +
                  " · " +
                  t(question.label)
                : t("Review answers")}
            </h3>
            {question ? (
              <>
                <p>{t(question.help)}</p>
                <p>
                  {t(
                    "In Ask Samarth, say “Answer” followed by your answer, or enter it here.",
                  )}
                </p>
                {question.options && (
                  <select
                    aria-label={t(question.label)}
                    value={interpreted}
                    onChange={(e) => {
                      setDraft({
                        ...draft,
                        raw: e.target.value,
                        source: "manual",
                      });
                      setError(false);
                    }}
                  >
                    <option value="">{t(question.placeholder)}</option>
                    {question.options.map((v) => (
                      <option key={v} value={v}>
                        {t(v)}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  aria-label={t("Answer")}
                  maxLength={180}
                  placeholder={t("Answer")}
                  value={
                    question.options?.includes(draft.raw)
                      ? t(draft.raw)
                      : draft.raw
                  }
                  onChange={(e) => {
                    setDraft({
                      ...draft,
                      raw: e.target.value,
                      source: "manual",
                    });
                    setError(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      next(false);
                    }
                  }}
                />
                {error && (
                  <p role="alert">
                    {t(
                      "Check your answer. For unclear amounts, choose the exact range.",
                    )}
                  </p>
                )}
                <div className="fg-buttons">
                  <button onClick={() => next(false)}>{t("Next")}</button>
                  <button onClick={() => next(true)}>{t("Skip")}</button>
                  <button
                    onClick={() => {
                      if (!draft.raw.trim()) return jump(fields.length);
                      if (!interpreted) return setError(true);
                      next(false);
                      setDraft((prev) => ({ ...prev, step: fields.length }));
                    }}
                  >
                    {t("Review answers")}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p>
                  {t(
                    "Only checked changes will be applied. Nothing will be submitted.",
                  )}
                </p>
                {draft.changed && (
                  <p role="status">{t("Manual changes kept. Review again.")}</p>
                )}
                {fields.map((f, i) => {
                  const row = draft.rows.find((r) => r.id === f.id);
                  return (
                    <div className="fg-row" key={f.id}>
                      <strong>{t(f.label)}</strong>
                      <span>
                        <small>{t("Current")}</small>
                        {display(f, state.values[f.id])}
                      </span>
                      <span>
                        <small>{t("Proposed")}</small>
                        {display(f, row?.value)}
                        {row && row.raw !== row.value && (
                          <small>{row.raw}</small>
                        )}
                      </span>
                      <div className="fg-buttons">
                        {row && (
                          <label>
                            <input
                              type="checkbox"
                              checked={row.confirmed}
                              onChange={() =>
                                setDraft({
                                  ...draft,
                                  rows: draft.rows.map((r) =>
                                    r === row
                                      ? { ...r, confirmed: !r.confirmed }
                                      : r,
                                  ),
                                })
                              }
                            />
                            {t("Apply")}
                          </label>
                        )}
                        <button
                          onClick={() => {
                            jump(i);
                            setDraft((prev) => ({ ...prev, editing: true }));
                          }}
                        >
                          {t("Edit")}
                        </button>
                      </div>
                    </div>
                  );
                })}
                <button
                  disabled={!applyDraft(formId, state, draft)}
                  onClick={apply}
                >
                  {t("Apply selected answers")}
                </button>
              </>
            )}
            <button onClick={() => setDraft(null)}>{t("Cancel")}</button>
          </>
        )}
      </section>
      <form
        ref={form}
        id={formId === "loan" ? "loanForm" : "startForm"}
        noValidate
        onSubmit={(e) => (draft ? e.preventDefault() : submit(e))}
      >
        <div className="form-grid">
          {fields.map((f) => {
            const props = {
              id: f.id,
              name: f.id,
              required: true,
              value: state.values[f.id] || "",
              onChange: (e) => manual(f.id, e.target.value),
            };
            return (
              <div key={f.id} className={"form-row" + (f.full ? " full" : "")}>
                <label htmlFor={f.id}>{t(f.label)}</label>
                {f.options ? (
                  <select {...props}>
                    <option value="">{t(f.placeholder)}</option>
                    {f.options.map((v) => (
                      <option key={v} value={v}>
                        {t(v)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    {...props}
                    type="text"
                    placeholder={t(f.placeholder)}
                  />
                )}
              </div>
            );
          })}
        </div>
        <fieldset
          disabled={!!draft}
          style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
        >
          {children}
        </fieldset>
      </form>
    </>
  );
}
