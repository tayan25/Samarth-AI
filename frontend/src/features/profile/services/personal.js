import { supabase } from "@/lib/supabase";
import { farmDay } from "@/features/daily-plan/plan";

const key = id => "samarth.personal.v1." + id;
const event = "samarth-personal-change";

export function choices(id) {
  try {
    const value = JSON.parse(localStorage.getItem(key(id)));
    return { region: value?.region === true, plan: value?.plan === true };
  } catch {
    return { region: false, plan: false };
  }
}

export function choose(id, source, enabled) {
  localStorage.setItem(key(id), JSON.stringify({ ...choices(id), [source]: enabled }));
  window.dispatchEvent(new CustomEvent(event, {detail:id}));
}

export function onPersonalChange(id, reset) {
  const local = e => { if (e.detail === id) reset(); };
  const remote = e => { if (!e.key || e.key === key(id)) reset(); };
  window.addEventListener(event, local);
  window.addEventListener("storage", remote);
  return () => {
    window.removeEventListener(event, local);
    window.removeEventListener("storage", remote);
  };
}

export function summarize(profile, rows) {
  const result = {};
  for (const field of ["district", "state", "occupation"]) {
    const value = profile?.[field];
    if (typeof value === "string" && value.trim())
      result[field] = value.trim().slice(0, 80);
  }
  if (Array.isArray(rows)) {
    result.checks = rows.slice(0,8).map(({ crop, next_due }) => ({ crop, next_due }));
    result.more = rows.length > 8;
  }
  return Object.keys(result).length ? result : undefined;
}

export async function personalContext(id, preview = false) {
  if (!id) return;
  const before = choices(id);
  if (!preview && !before.region && !before.plan) return;
  const signal = AbortSignal.timeout(2500);
  const [profile, plots] = await Promise.all([
    (preview || before.region) && supabase.from("profiles")
      .select("district,state,occupation").eq("id", id).abortSignal(signal).maybeSingle(),
    (preview || before.plan) && supabase.from("farm_plots")
      .select("crop,next_due").eq("user_id", id).order("next_due").order("id")
      .limit(9).abortSignal(signal),
  ]);
  const after = choices(id);
  return summarize(
    preview || (before.region && after.region) ? profile?.data : null,
    preview || (before.plan && after.plan) ? plots?.data : null,
  );
}

// Reconnect on the next turn after a schedule edit or a change of farm day.
export function planVersion(id) {
  if (!id || !choices(id).plan) return "";
  try { return farmDay() + localStorage.getItem(key(id) + ".revision"); }
  catch { return farmDay(); }
}
export function planUpdated(id) {
  if (!id || !choices(id).plan) return;
  try { localStorage.setItem(key(id) + ".revision", String(Date.now())); }
  catch { /* storage disabled */ }
}
