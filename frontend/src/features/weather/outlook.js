// Precipitation applies to the preceding hour. Label that interval, including midnight.
export function fresh(stamp, now) {
  const age = now - stamp * 1000;
  return Number.isInteger(stamp) && age >= 0 && age < 3600000;
}
export function forecastZone(zone) {
  try {
    if (zone && typeof zone === "string") {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      return zone;
    }
  } catch {
    /* invalid timezone */
  }
  return null;
}
export function risks(h) {
  const warnings = [];
  if ([95, 96, 99].includes(h.code)) warnings.push("storm");
  if ([65, 82].includes(h.code) || h.mm >= 10) warnings.push("rain");
  if (h.gust >= 50 || h.wind >= 40) warnings.push("wind");
  if (h.temp >= 40) warnings.push("heat");
  if (Number.isFinite(h.temp) && h.temp <= 0) warnings.push("frost");
  return warnings;
}
export function warnings(hours, now) {
  const found = new Map();
  for (const h of hours) {
    if (h.time <= now / 1000 || h.time > now / 1000 + 86400) continue;
    for (const key of risks(h)) if (!found.has(key)) found.set(key, h.time);
  }
  return [...found];
}
export function interval(hours, day, now, task) {
  if (!Number.isFinite(day.rise) || !Number.isFinite(day.set)) return null;
  const spray = task === "spray";
  const count = spray ? 4 : 3;
  const suitable = (h) =>
    [h.mm, h.temp, h.humidity, h.gust, h.wind, h.chance, h.code].every(
      Number.isFinite,
    ) &&
    [0, 1, 2, 3].includes(h.code) &&
    h.mm === 0 &&
    h.chance <= 20 &&
    h.chance >= 0 &&
    h.temp > 4 &&
    h.temp <= (spray ? 30 : 35) &&
    h.humidity >= (spray ? 45 : 0) &&
    h.humidity <= (spray ? 85 : 80) &&
    h.wind >= (spray ? 5 : 0) &&
    h.wind <= (spray ? 12 : 20) &&
    h.gust >= 0 &&
    h.gust <= (spray ? 16 : 30);
  for (let i = 0; i + count <= hours.length; i++) {
    const group = hours.slice(i, i + count);
    const start = group[0].time - 3600;
    if (
      start < now / 1000 ||
      start < day.rise + (spray ? 7200 : 3600) ||
      group.at(-1).time > day.set
    )
      continue;
    if (group.every((h, j) => h.time === start + 3600 * (j + 1) && suitable(h)))
      return [start, start + (spray ? 3600 : 10800)];
  }
  return null;
}
export function splitDays(outlook, now) {
  const zone = forecastZone(outlook?.zone);
  if (
    !zone ||
    !fresh(outlook.time, now) ||
    !Array.isArray(outlook.days) ||
    !Array.isArray(outlook.hours)
  )
    return [];
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const key = (s) => date.format(s * 1000);
  const hours = outlook.hours.filter(
    (h) =>
      Number.isInteger(h?.time) &&
      h.time > now / 1000 &&
      h.time <= now / 1000 + 7 * 86400,
  );
  return outlook.days
    .filter(
      (d) =>
        Number.isInteger(d?.time) &&
        d.time > now / 1000 - 26 * 3600 &&
        d.time <= now / 1000 + 7 * 86400,
    )
    .map((d) => ({
      ...d,
      hours: hours.filter((h) => key(h.time - 1) === key(d.time)),
    }))
    .filter((d) => d.hours.length || key(d.time) === key(now / 1000));
}
