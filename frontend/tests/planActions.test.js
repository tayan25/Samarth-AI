import { expect, test } from "vitest";
import { actions, preview, requestedAction } from "../src/features/assistant/services/planActions";

test("translated action labels request the correct review", () => {
  const catalogs = import.meta.glob("../src/i18n/*.json", { eager: true, import: "default" });
  for (const labels of Object.values(catalogs)) {
    for (const [key, label] of Object.entries(actions)) {
      expect(labels[label]).toBeTruthy();
      expect(requestedAction(labels[label], text => labels[text])).toBe(key);
    }
  }
});

test("only explicit requests start a review", () => {
  const identity = value => value;
  expect(requestedAction("Please mark task done.", identity)).toBe("done");
  for (const command of ["yes", "confirm", "delete plot", "don't mark task done", "how do I complete task?", "complete task and delete plot"]) {
    expect(requestedAction(command, identity)).toBeUndefined();
  }
});

test("review excludes future checks, unchanged reminders and unsupported operations", () => {
  const plot = { next_due: "2026-12-20", interval_days: 3, remind: true };
  expect(preview(plot, "done", "2026-12-19")).toBeNull();
  expect(preview(plot, "done", "2026-12-20").next_due).toBe("2026-12-23");
  expect(preview(plot, "postponed", "2026-12-20").next_due).toBe("2026-12-21");
  expect(preview(plot, "enable")).toBeNull();
  expect(preview(plot, "disable")).toEqual({remind:false});
  expect(preview(plot, "remove")).toBeNull();
});
