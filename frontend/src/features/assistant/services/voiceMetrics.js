import { activePilot, countPilotTurn } from "@/features/pilot/session";
// Per-tab aggregate counters only. Never persist a transcript or microphone data.
export const METRICS_KEY = "samarth.voice.metrics.v1";
export function createVoiceMetrics() {
  let locale, submitted, first, pilot;
  function begin(language) {
    locale = language;
    pilot = activePilot();
    submitted = first = undefined;
  }
  function submit() {
    if (locale) submitted = performance.now();
  }
  function audio() {
    if (submitted !== undefined && first === undefined)
      first = Math.max(0, Math.round(performance.now() - submitted));
  }
  function finish(failed = false) {
    if (!locale) return;
    countPilotTurn(pilot, failed);
    try {
      const all = JSON.parse(sessionStorage.getItem(METRICS_KEY) || "{}");
      const row = all[locale] ?? {
        turns: 0,
        failed: 0,
        audioTurns: 0,
        totalFirstAudioMs: 0,
      };
      row.turns++;
      if (failed) row.failed++;
      if (first !== undefined) {
        row.audioTurns++;
        row.totalFirstAudioMs += first;
      }
      all[locale] = row;
      sessionStorage.setItem(METRICS_KEY, JSON.stringify(all));
    } catch {
      // Blocked browser storage should never stop a conversation.
    }
    locale = undefined;
  }
  return {
    begin,
    submit,
    audio,
    finish,
    cancel() {
      locale = undefined;
    },
  };
}
