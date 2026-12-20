import { shift, farmDay, localForecast } from "../daily-plan/plan";
import { fresh, forecastZone, warnings } from "../weather/outlook";

export const kinds = {
  water: "Check soil before watering",
  fertilizer: "Fertilizer schedule",
  harvest: "Check harvest readiness",
  scheme: "Scheme deadline",
  loan: "Loan application reminder",
};

export function heavyRain(weather, now) {
  const data = weather?.outlook;
  if (
    !weather?.location ||
    weather.fallback ||
    /^unknown/i.test(weather.location) ||
    !fresh(data?.time, now) ||
    !forecastZone(data?.zone) ||
    !Array.isArray(data.hours)
  )
    return null;
  const hours = data.hours.filter((h) => Number.isInteger(h?.time));
  return warnings(hours, now).find(([risk]) => risk === "rain")?.[1] ?? null;
}

export function collect(plan, weather, applications, reminders) {
  const { today, now } = plan;
  const rain = heavyRain(weather, now);
  const wet = localForecast(weather, now)?.chance >= 70;
  const items = reminders.map((item) => ({ ...item, manual: true }));
  if (!plan.error)
    for (const plot of plan.plots || []) {
      if (plot.remind)
        items.push({
          id: "plot-" + plot.id,
          kind: "water",
          label: plot.label,
          day: plot.next_due,
          href: "#daily-plan",
        });
    }
  for (const row of applications || []) {
    if (row.stage === "closed" || !row.remind_on) continue;
    items.push({
      id: "app-" + row.program,
      kind: ["mudra", "loan"].includes(row.program) ? "loan" : "scheme",
      program: row.program,
      day: row.remind_on,
      href: "#applications",
    });
  }
  const sorted = items.sort((a, b) => a.day.localeCompare(b.day));
  if (rain)
    sorted.unshift({
      id: "rain",
      day: today,
      kind: "rain",
      href: "#farm-weather",
      time: rain,
    });
  return sorted.map((item) => ({
    ...item,
    key: item.id + "@" + item.day,
    title:
      item.kind === "rain"
        ? "Heavy rain possible within 24 hours"
        : item.kind === "water" && item.day <= today && wet
          ? "Rain expected. Check soil moisture before watering."
          : kinds[item.kind],
  }));
}

export function complete(items, id, today) {
  return items.flatMap((item) =>
    item.id !== id
      ? [item]
      : item.repeat
        ? [{ ...item, day: shift(today, item.repeat) }]
        : [],
  );
}

export function read(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(data?.items))
      return {
        items: data.items.filter(
          (r) =>
            r &&
            Object.hasOwn(kinds, r.kind) &&
            typeof r.id === "string" &&
            typeof r.label === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(r.day) &&
            Number.isInteger(r.repeat) &&
            r.repeat >= 0 &&
            r.repeat <= 365,
        ),
        muted:
          data.mutedDay === farmDay() && Array.isArray(data.muted)
            ? data.muted
            : [],
        mutedDay: data.mutedDay,
        enabled: data.enabled === true,
      };
  } catch {
    /* Keep server reminders available when local storage is blocked. */
  }
  return { items: [], muted: [], enabled: false };
}
