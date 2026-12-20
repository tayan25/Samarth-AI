import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/i18n/Language";
import { farmDay, shift } from "../../daily-plan/plan";
import { notify } from "../services/farmService";
import { categories, safeNote } from "../services/notes";
import "./memory.css";

export default function MemoryEditor({row, close}) {
  const {t} = useLanguage();
  const ref = useRef(null);
  const [note, setNote] = useState(row.note);
  const [category, setCategory] = useState(row.category);
  const [expiry, setExpiry] = useState(row.expires_on || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const valid = safeNote(note) && (!expiry || expiry > farmDay());
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    try {
      const fields = {note:note.trim(), category, expires_on:expiry || null};
      const table = supabase.from("conversation_memories");
      const request = row.id
        ? table.update({...fields, revision:row.revision+1}).eq("user_id",row.user_id).eq("id",row.id).eq("revision",row.revision)
        : table.insert({...fields,user_id:row.user_id,source_day:row.source_day});
      const {error,data} = await request.select("id");
      if (error || data?.length !== 1) throw Error();
      close(true);
      notify(row.id ? "memory-change" : "memory-added");
    } catch {
      setBusy(false);
      setError(true);
    }
  }
  return createPortal(
    <dialog className="memory-ui note-review" ref={ref} aria-label={t("Conversation memories")}
      onCancel={event=>{event.preventDefault(); if(!busy) close(false);}}>
      <form onSubmit={submit}>
        <h2>{t("Conversation memories")}</h2>
        <p>{row.source_day} · {t("Only save facts you want Samarth to remember. Deleting history does not delete these facts.")}</p>
        <label>{t("Select a type")}
          <select value={category} onChange={e=>setCategory(e.target.value)}>
            {Object.entries(categories).map(([k,v])=><option key={k} value={k}>{t(v)}</option>)}
          </select>
        </label>
        <label>{t("Saved fact")}
          <textarea required maxLength={240} rows={3} value={note} onChange={e=>setNote(e.target.value)} />
        </label>
        <p>{t("Keep private details out of memories.")}</p>
        <label>{t("Expires on (optional)")}
          <input type="date" min={shift(farmDay(),1)} value={expiry} onChange={e=>setExpiry(e.target.value)} />
        </label>
        {error && <p role="alert">{t("Please try again.")}</p>}
        <button type="button" disabled={busy} onClick={()=>close(false)}>{t("Cancel")}</button>
        <button type="submit" disabled={busy || !valid}>{t("Save changes")}</button>
      </form>
    </dialog>,document.body);
}
