// One opt-in session per tab, memory only. Never attach an account or transcript.
let current = null;
export const tasks = ["voice", "plan", "checklist", "photo"];
export function startPilot(task) {
  if (!tasks.includes(task) || current) return;
  current = { version: 1, id: crypto.randomUUID(), task, turns: 0, failed: 0 };
}
export function activePilot() {
  return current;
}
export function countPilotTurn(session, failed) {
  if (session && current === session) {
    current.turns++;
    if (failed) current.failed++;
  }
}
export function discardPilot() {
  current = null;
}
export function pilotReport(locale, completed, helpful) {
  if (
    !current ||
    typeof completed !== "boolean" ||
    ![true, false, null].includes(helpful)
  )
    throw Error();
  return { ...current, locale, completed, helpful };
}
