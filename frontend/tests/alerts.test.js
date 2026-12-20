import { it, expect, vi } from "vitest";
import {
  collect,
  complete,
  heavyRain,
  read,
} from "../src/features/notifications/alerts";
it("keeps local account settings separate and handles blocked storage", () => {
  const store = new Map([
    ["owner-a", JSON.stringify({ items: [], enabled: true })],
  ]);
  vi.stubGlobal("localStorage", { getItem: (key) => store.get(key) ?? null });
  try {
    expect(read("owner-a").enabled).toBe(true);
    expect(read("owner-b").enabled).toBe(false);
    vi.stubGlobal("localStorage", {
      getItem() {
        throw Error();
      },
    });
    expect(read("owner-a").enabled).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
const now = Date.parse("2026-12-17T12:00Z");
const today = "2026-12-17";
const plot = { id: 1, label: "Roof", next_due: today, remind: true };
const plan = { today, now, plots: [plot, { ...plot, id: 2, remind: false }] };
const weather = {
  location: "Kolkata",
  outlook: {
    zone: "Asia/Kolkata",
    time: now / 1000,
    hours: [{ time: now / 1000 + 3600, mm: 11 }],
  },
};
it("requires fresh local rain within 24 hours", () => {
  expect(heavyRain(weather, now)).toBe(now / 1000 + 3600);
  expect(heavyRain({ ...weather, fallback: true }, now)).toBeNull();
  expect(heavyRain(weather, now + 3600000)).toBeNull();
  expect(heavyRain(weather, now - 1)).toBeNull();
  for (const h of [
    { time: now / 1000 + 90000, code: 65 },
    { time: now / 1000 + 600, chance: 95, mm: 0 },
  ]) {
    expect(
      heavyRain(
        { ...weather, outlook: { ...weather.outlook, hours: [h] } },
        now,
      ),
    ).toBeNull();
  }
});
it("combines opted-in checks, active deadlines and scheduled reminders", () => {
  const rows = ["scheme", "mudra", "loan"].map((program) => ({
    program,
    remind_on: today,
    stage: program === "loan" ? "closed" : "open",
  }));
  const items = collect(plan, weather, rows, [
    { id: "1", kind: "harvest", day: "2026-12-20" },
  ]);
  expect(items.map((i) => i.kind)).toEqual([
    "rain",
    "water",
    "scheme",
    "loan",
    "harvest",
  ]);
  expect(collect({ ...plan, error: "offline" }, null, null, [])).toEqual([]);
});
it("repeats from completion and removes one-off reminders", () => {
  const items = [
    { id: "a", repeat: 15 },
    { id: "b", repeat: 0 },
  ];
  expect(complete(complete(items, "a", today), "b", today)).toEqual([
    { id: "a", repeat: 15, day: "2027-01-01" },
  ]);
});
