import { useEffect, useState, useRef } from "react";
import { useLanguage } from "@/i18n/Language";
import { supabase } from "@/lib/supabase";
import { monthRows, paise, summarize } from "./report";
import VoiceExpense from "./VoiceExpense";
import "./ledger.css";

function blank(today) {
  return {
    kind: "expense",
    crop: "",
    rupees: "",
    note: "",
    entry_day: today,
    draftId: crypto.randomUUID(),
  };
}

export default function Ledger({ owner, today, voice }) {
  const { t, locale } = useLanguage();
  const [month, select] = useState(today.slice(0, 7));
  const [entry, set] = useState(() => blank(today));
  const [pending, pause] = useState(false);
  const [speech, listening] = useState(false);
  const [review, confirmDraft] = useState(false);
  const [error, warn] = useState("");
  const [records, show] = useState(null);
  const [version, refresh] = useState(0);
  const [open, expand] = useState(() => location.hash === "#farm-ledger");
  const form = useRef(null);
  const busy = pending || speech;
  const format = new Intl.NumberFormat(locale + "-IN", {
    style: "currency",
    currency: "INR",
  });
  const money = (n) => format.format(n / 100);
  function reset() {
    set(blank(today));
    confirmDraft(false);
    warn("");
  }
  useEffect(() => {
    if (!open) return;
    let active = true;
    show(null);
    monthRows(supabase, owner, month)
      .then((rows) => {
        const report = summarize(rows);
        if (active) show({ rows, report });
      })
      .catch(() => {
        if (active) show({ error: true });
      });
    return () => {
      active = false;
    };
  }, [month, owner, version, open]);
  function reload() {
    show(null);
    refresh((n) => n + 1);
  }
  function update(e) {
    set({ ...entry, [e.target.name]: e.target.value });
  }
  async function save(e) {
    e.preventDefault();
    const fields = {
      crop: entry.crop.trim(),
      note: entry.note.trim(),
      kind: entry.kind,
      entry_day: entry.entry_day,
      amount_paise: paise(entry.rupees),
    };
    if (!fields.crop || !fields.amount_paise) {
      warn("Check the amount and crop name.");
      return;
    }
    await mutate(entry, fields);
  }
  async function mutate(row, fields) {
    if (busy) return;
    if (!fields && !window.confirm(t("Delete this entry?"))) return;
    pause(true);
    warn("");
    try {
      const table = supabase.from("farm_ledger");
      const query = !row.id
        ? table.insert({ ...fields, user_id: owner, id: row.draftId })
        : (fields
            ? table.update({ ...fields, revision: crypto.randomUUID() })
            : table.delete()
          )
            .eq("user_id", owner)
            .eq("id", row.id)
            .eq("revision", row.revision);
      const { data, error } = await query.select("id");
      if (error || data?.length !== 1) throw Error();
      if (fields) {
        select(fields.entry_day.slice(0, 7));
        reset();
      }
      reload();
    } catch {
      warn("Please try again.");
      reload();
    } finally {
      pause(false);
    }
  }
  async function download() {
    pause(true);
    warn("");
    try {
      const { statement } = await import("./pdf");
      await statement(month, records.rows, records.report, t, money);
    } catch {
      warn("Please try again.");
    } finally {
      pause(false);
    }
  }
  function totals(item) {
    return (
      <dl>
        {[
          ["sale", "Harvest sales"],
          ["expense", "Expenses"],
          ["net", "Profit or loss"],
        ].map(([k, title]) => (
          <div key={k}>
            <dt>{t(title)}</dt>
            <dd className={item[k] < 0 ? "loss" : ""}>{money(item[k])}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <section id="farm-ledger" className="farm-tool ledger">
      <details
        open={open}
        onToggle={(e) => {
          expand(e.currentTarget.open);
          if (!e.currentTarget.open) listening(false);
        }}
      >
        <summary>
          <h2>{t("Farm income and expenses")}</h2>
        </summary>
        {open && (
          <>
            <h3>{t(entry.id ? "Edit entry" : "New entry")}</h3>
            {!entry.id && !pending && (
              <VoiceExpense
                blocked={voice.live || voice.listening || voice.replying}
                busy={speech}
                setBusy={listening}
                apply={(draft) => {
                  set({ ...blank(today), ...draft });
                  confirmDraft(true);
                  warn("");
                }}
              />
            )}
            {review && (
              <strong role="status">
                {t("Review the crop and amount before saving.")}
              </strong>
            )}
            <form onSubmit={save} ref={form}>
              <fieldset disabled={busy}>
                <label>
                  {t("Transactions")}
                  <select name="kind" value={entry.kind} onChange={update}>
                    <option value="expense">{t("Expense")}</option>
                    <option value="sale">{t("Harvest sale")}</option>
                  </select>
                </label>
                <label>
                  {t("Crop name")}
                  <input
                    name="crop"
                    value={entry.crop}
                    onChange={update}
                    required
                    maxLength={60}
                  />
                </label>
                <label>
                  {t("Amount in rupees")}
                  <input
                    name="rupees"
                    value={entry.rupees}
                    onChange={update}
                    inputMode="decimal"
                    required
                    maxLength={12}
                  />
                </label>
                <label>
                  {t("Entry date")}
                  <input
                    type="date"
                    name="entry_day"
                    value={entry.entry_day}
                    onChange={update}
                    min="1900-01-01"
                    max={today}
                    required
                  />
                </label>
                <label>
                  {t("Notes")}
                  <input
                    name="note"
                    value={entry.note}
                    onChange={update}
                    maxLength={140}
                  />
                </label>
                <button>{t(entry.id ? "Save changes" : "Save entry")}</button>
                <button type="button" onClick={reset}>
                  {t("Cancel")}
                </button>
              </fieldset>
            </form>
            {error && <p role="alert">{t(error)}</p>}
            <div className="ledger-top">
              <h3>{t("Monthly statement")}</h3>
              <label>
                {t("Report month")}
                <input
                  type="month"
                  disabled={busy}
                  min="1900-01"
                  max={today.slice(0, 7)}
                  value={month}
                  onChange={(e) => {
                    if (e.target.value && e.target.validity.valid) {
                      select(e.target.value);
                      show(null);
                    }
                  }}
                />
              </label>
              <button disabled={busy} onClick={reload}>
                {t("Reload entries")}
              </button>
            </div>
            {!records ? (
              <p role="status">…</p>
            ) : records.error ? (
              <p role="alert">{t("Please try again.")}</p>
            ) : !records.rows.length ? (
              <p>{t("No entries this month.")}</p>
            ) : (
              <>
                {totals(records.report.total)}
                <p>{t("Recorded sales minus recorded expenses.")}</p>
                <button disabled={busy} onClick={download}>
                  {t("Download PDF")}
                </button>
                <h3>{t("By crop")}</h3>
                {records.report.crops.map((item) => (
                  <article key={item.crop}>
                    <strong>{item.crop}</strong>
                    {totals(item)}
                  </article>
                ))}
                <h3>{t("Transactions")}</h3>
                {records.rows.map((row) => (
                  <div key={row.id} className="ledger-line">
                    <div>
                      <strong>
                        {row.crop} ·{" "}
                        {t(row.kind === "sale" ? "Harvest sale" : "Expense")} ·{" "}
                        {money(row.amount_paise)}
                      </strong>
                      <div>
                        {row.entry_day} {row.note}
                      </div>
                    </div>
                    <button
                      disabled={busy || !!entry.id}
                      onClick={() => {
                        set({
                          ...row,
                          rupees: (row.amount_paise / 100).toFixed(2),
                        });
                        confirmDraft(false);
                        form.current.scrollIntoView({ block: "center" });
                      }}
                    >
                      {t("Edit entry")}
                    </button>
                    <button
                      disabled={busy || !!entry.id}
                      onClick={() => mutate(row, null)}
                    >
                      {t("Delete entry")}
                    </button>
                  </div>
                ))}
              </>
            )}
          </>
        )}
      </details>
    </section>
  );
}
