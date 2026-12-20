import { supabase } from "@/lib/supabase";

export async function preferences(id, signal) {
  const { data, error } = await supabase
    .from("farm_preferences")
    .select("crops,area,irrigation,save_history,memory_enabled,facts")
    .eq("user_id", id)
    .abortSignal(signal)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function notify(type) {
  window.dispatchEvent(new Event(type));
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel("samarth-farm");
  channel.postMessage(type);
  channel.close();
}

export function watchFarm(callback) {
  const events = ["farm-settings", "farm-history", "farm-delete", "memory-change", "memory-added"];
  const handle = (event) => callback(event.type);
  events.forEach((type) => window.addEventListener(type, handle));
  const channel =
    typeof BroadcastChannel !== "undefined" &&
    new BroadcastChannel("samarth-farm");
  if (channel)
    channel.onmessage = ({ data }) => {
      if (events.includes(data)) callback(data);
    };
  return () => {
    events.forEach((type) => window.removeEventListener(type, handle));
    if (channel) channel.close();
  };
}

export async function savePreferences(user_id, fields) {
  const { error } = await supabase
    .from("farm_preferences")
    .upsert({ ...fields, user_id });
  if (error) throw error;
  notify("farm-settings");
}
export async function exchanges(id, count) {
  const { data, error } = await supabase
    .from("farm_exchanges")
    .select("id,question,answer,created_at")
    .eq("user_id", id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(count);
  if (error) throw error;
  return data;
}
export async function removeExchanges(userId, id) {
  let query = supabase.from("farm_exchanges").delete().eq("user_id", userId);
  if (id) query = query.eq("id", id);
  const { error } = await query;
  if (error) throw error;
  notify("farm-delete");
}

export function transcript(
  user_id,
  enabled,
  save = async (row) => supabase.from("farm_exchanges").insert(row),
) {
  let question = "",
    answer = "",
    typed = false;
  function begin(text = "") {
    question = text;
    typed = !!text;
    answer = "";
  }
  async function receive(message) {
    if (!enabled) return;
    if (message.type === "transcript" && !typed) question += message.text;
    if (message.type === "assistant_transcript") answer += message.text;
    if (message.type !== "turn_complete") return;
    const row = { user_id, question: question.trim(), answer: answer.trim() };
    begin();
    if (!row.question || !row.answer) return;
    const { error } = await save(row);
    if (error) throw error;
    notify("farm-history");
  }
  return { begin, receive };
}
