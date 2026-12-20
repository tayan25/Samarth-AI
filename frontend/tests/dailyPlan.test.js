import { describe, it, expect } from "vitest";
import {
  farmDay,
  calendar,
  firstCheck,
  resolveTask,
  localForecast,
} from "@/features/daily-plan/plan";
const day = "2026-12-31";
const mint = { id: 1, next_due: day, interval_days: 1 };
const tomato = { id: 2, next_due: day, interval_days: 3 };
describe("daily schedule", () => {
  it("uses the Indian day across the UTC year boundary", () => {
    expect(farmDay(Date.parse("2026-12-31T18:29:59Z"))).toBe(day);
    expect(farmDay(Date.parse("2026-12-31T18:30:00Z"))).toBe("2027-01-01");
  });
  it("skips future plantings and keeps separate cycles", () => {
    expect(firstCheck(null, day)).toBe(day);
    expect(firstCheck("2026-12-01", day)).toBe(day);
    expect(firstCheck("2027-01-08", day)).toBe("2027-01-08");
    const done = { ...tomato, ...resolveTask(tomato, "done", day) };
    const days = calendar([mint, done], day);
    expect(days[0].plots).toEqual([mint]);
    expect(days[3].plots).toEqual([mint, done]);
    expect(days[6].plots).toEqual([mint, done]);
    expect(() => resolveTask(done, "dismissed", day)).toThrow();
  });
  it("postpones once or skips a whole cycle without generating a backlog", () => {
    expect(resolveTask(tomato, "postponed", day).next_due).toBe("2027-01-01");
    expect(resolveTask(tomato, "dismissed", day).next_due).toBe("2027-01-03");
    expect(resolveTask(tomato, "done", "2027-01-05").next_due).toBe(
      "2027-01-08",
    );
  });
});
describe("forecast freshness", () => {
  const now = Date.parse("2026-12-31T20:00:00Z");
  const time = now / 1000;
  const hours = [10, 80, 45].map((chance, i) => ({
    time: time + 3600 * (i + 1),
    chance,
  }));
  const weather = { location: "Kolkata", forecast: { time, hours } };
  it("uses the maximum of the next three hours", () => {
    expect(localForecast(weather, now).chance).toBe(80);
  });
  it("accepts local hourly boundaries at half past the UTC hour", () => {
    const forecast = {
      time: 1797237000,
      hours: [1797240600, 1797244200, 1797247800].map((time) => ({
        time,
        chance: 65,
      })),
    };
    expect(localForecast({ ...weather, forecast }, 1797237200000).chance).toBe(
      65,
    );
  });
  it("never recommends from stale, future, partial, fallback or missing data", () => {
    for (const item of [
      null,
      { ...weather, fallback: true },
      { ...weather, location: "Unknown" },
      { location: "Kolkata", rain_chance: 100 },
      ...[
        { time: time - 3600, hours },
        { time: time + 60, hours },
        { time, hours: hours.slice(1) },
        { time, hours: [...hours.slice(0, 2), { ...hours[2], chance: null }] },
      ].map((forecast) => ({ ...weather, forecast })),
    ]) {
      expect(localForecast(item, now)?.chance).toBeUndefined();
    }
  });
});
