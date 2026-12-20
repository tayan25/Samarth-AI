import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { farmDay, resolveTask, firstCheck } from "./plan";
import { planUpdated } from "@/features/profile/services/personal";

export function usePlan(owner) {
  const [plots, setPlots] = useState(null);
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const version = useRef(0);
  const today = farmDay(now);
  const reload = useCallback(async () => {
    const token = ++version.current;
    setNow(Date.now());
    try {
      const { data, error } = await supabase
        .from("farm_plots")
        .select("*")
        .eq("user_id", owner)
        .order("next_due")
        .order("id");
      if (error || !Array.isArray(data)) throw Error();
      if (token === version.current) {
        setPlots(data);
        setError("");
      }
    } catch {
      if (token === version.current) setError("Please try again.");
    }
  }, [owner]);
  useEffect(() => {
    reload();
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 30000);
    const refresh = () => {
      if (!document.hidden) reload();
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [reload]);
  async function change(action, plot, reviewedDay) {
    if (busy) return false;
    setBusy(true);
    setError("");
    const day = farmDay();
    try {
      const table = supabase.from("farm_plots");
      let query;
      if (action === "add") {
        query = table.insert({
          ...plot,
          user_id: owner,
          next_due: firstCheck(plot.sown, day),
        });
      } else {
        if (day !== today || (reviewedDay && reviewedDay !== day)) {
          await reload();
          return false;
        }
        query = (
          action === "remove"
            ? table.delete()
            : table.update(
                action === "remind"
                  ? { remind: !plot.remind }
                  : resolveTask(plot, action, day),
              )
        )
          .eq("user_id", owner)
          .eq("id", plot.id)
          .eq("next_due", plot.next_due);
        if (reviewedDay) {
          query = query.eq("remind", plot.remind)
            .eq("interval_days", plot.interval_days)
            .eq("label", plot.label)
            .eq("crop", plot.crop);
        }
      }
      const { data, error } = await query.select("*");
      if (error) throw error;
      if (!data?.length) {
        await reload();
        setError("This planting has changed. Please try again.");
        return false;
      }
      version.current++;
      planUpdated(owner);
      setPlots((current) =>
        [
          ...current.filter((row) => row.id !== plot.id),
          ...(action === "remove" ? [] : data),
        ].sort((a, b) => a.next_due.localeCompare(b.next_due)),
      );
      return true;
    } catch {
      setError("Please try again.");
      return false;
    } finally {
      setBusy(false);
      setNow(Date.now());
    }
  }
  return { plots, now, today, change, busy, error, reload };
}
