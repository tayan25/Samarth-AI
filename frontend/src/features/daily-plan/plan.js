// Civil dates in India. Store YYYY-MM-DD, never a browser-local midnight.
export function farmDay(now = Date.now()) {
  return new Date(now + 330 * 60000).toISOString().slice(0, 10);
}
export function shift(day, days) {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function firstCheck(sown, today) {
  return sown && sown > today ? sown : today;
}
export function resolveTask(plot, action, today) {
  if (
    plot.next_due > today ||
    !["done", "dismissed", "postponed"].includes(action)
  )
    throw Error("Task not due");
  return {
    acted_on: today,
    last_action: action,
    next_due: shift(today, action === "postponed" ? 1 : plot.interval_days),
  };
}
export function calendar(plots, today) {
  return Array.from({ length: 7 }, (_, i) => {
    const day = shift(today, i);
    return {
      day,
      plots: plots.filter((plot) => {
        const first = plot.next_due < today ? today : plot.next_due;
        return (
          first <= day &&
          ((Date.parse(day) - Date.parse(first)) / 86400000) %
            plot.interval_days ===
            0
        );
      }),
    };
  });
}
export function localForecast(weather, now) {
  const forecast = weather?.forecast;
  if (
    !weather?.location ||
    weather.fallback ||
    /^unknown/i.test(weather.location) ||
    !Number.isInteger(forecast?.time)
  )
    return null;
  const age = now - forecast.time * 1000;
  if (age < 0 || age >= 3600000) return { stale: true };
  if (!Array.isArray(forecast.hours)) return null;
  // Local hourly boundaries can fall at :30 UTC, including in India.
  const next = forecast.hours.find(
    (h) => Number.isInteger(h?.time) && h.time > now / 1000,
  )?.time;
  if (!next || next > now / 1000 + 3600) return null;
  const values = [0, 1, 2].map(
    (i) => forecast.hours.find((h) => h?.time === next + i * 3600)?.chance,
  );
  if (!values.every((n) => Number.isFinite(n) && n >= 0 && n <= 100))
    return null;
  return { chance: Math.max(...values), stale: false };
}
