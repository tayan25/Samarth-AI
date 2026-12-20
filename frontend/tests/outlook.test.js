import { expect, it } from "vitest";
import { interval, warnings, splitDays } from "@/features/weather/outlook";
const time = Date.parse("2026-12-14T00:00:00+05:30") / 1000;
const day = { time, rise: time + 6 * 3600, set: time + 18 * 3600 };
const hours = Array.from({ length: 4 }, (_, i) => ({
  time: time + (9 + i) * 3600,
  mm: 0,
  chance: 5,
  humidity: 60,
  wind: 8,
  gust: 12,
  temp: 22,
  code: 1,
}));
it("uses full daylight intervals and avoids missing, wet, still and gusty spray periods", () => {
  expect(interval(hours, day, time * 1000, "spray")).toEqual([
    day.rise + 7200,
    hours[0].time,
  ]);
  for (const patch of [
    { mm: 0.5 },
    { chance: null },
    { wind: 0 },
    { gust: 25 },
    { humidity: 98 },
    { code: 95 },
    { time: 1 },
  ])
    expect(
      interval(
        [...hours.slice(0, 3), { ...hours[3], ...patch }],
        day,
        time * 1000,
        "spray",
      ),
    ).toBeNull();
  expect(interval(hours, day, time * 1000, "harvest")).toEqual([
    day.rise + 7200,
    hours[2].time,
  ]);
  expect(
    interval(hours, day, (hours[1].time + 1) * 1000, "harvest"),
  ).toBeNull();
});
it("reports first hazard only, excluding distant or expired values", () => {
  const severe = { code: 95, gust: 70, temp: 42, mm: 14 };
  const list = warnings(
    [
      { time: time - 5, temp: 0 },
      ...hours.map((h) => ({ ...h, ...severe })),
      { time: time + 86401, temp: -2 },
    ],
    time * 1000,
  );
  expect(list.map((x) => x[0])).toEqual(["storm", "rain", "wind", "heat"]);
  expect(warnings([{ time: time + 1, temp: null }], time * 1000)).toEqual([]);
});
it("assigns midnight precipitation to the preceding Indian day and rejects stale feeds", () => {
  const week = {
    time,
    zone: "Asia/Kolkata",
    days: [day, { time: time + 86400 }],
    hours: [{ time: time + 86400 }, { time: time + 90000 }],
  };
  expect(splitDays(week, time * 1000).map((d) => d.hours.length)).toEqual([
    1, 1,
  ]);
  for (const now of [time - 1, time + 3600])
    expect(splitDays(week, now * 1000)).toEqual([]);
  expect(splitDays({ ...week, zone: "bad-zone" }, time * 1000)).toEqual([]);
});
