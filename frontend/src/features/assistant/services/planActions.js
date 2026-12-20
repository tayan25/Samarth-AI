import { resolveTask } from "../../daily-plan/plan";

export const actions = {
  done: "Mark task done",
  postponed: "Postpone task until tomorrow",
  enable: "Turn on plot reminders",
  disable: "Turn off plot reminders",
};

const aliases = {
  done: ["mark task as done", "complete task", "mark my task done", "কাজ শেষ", "काम पूरा हुआ"],
  postponed: ["postpone task", "postpone task to tomorrow", "move task to tomorrow"],
  enable: ["enable plot reminders", "turn on reminders"],
  disable: ["disable plot reminders", "turn off reminders"],
};

const clean = text => text.normalize("NFC").toLowerCase().trim().replace(/\s+/gu, " ").replace(/[.!।]+$/u, "").trim();

export function requestedAction(text, t) {
  if (!text || text.length > 120) return;
  const command = clean(text).replace(/^(?:samarth,? )?(?:please )?/, "");
  return Object.keys(actions).find(key =>
    [actions[key], t(actions[key]), ...aliases[key]].some(label => clean(label) === command));
}

export function preview(plot, action, day) {
  if (!plot) return null;
  if (action === "enable" || action === "disable") {
    const remind = action === "enable";
    return plot.remind === remind ? null : { remind };
  }
  if (plot.next_due > day || !["done", "postponed"].includes(action)) return null;
  return resolveTask(plot, action, day);
}
