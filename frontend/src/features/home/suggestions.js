import { localForecast, shift } from "../daily-plan/plan";
import { forecastZone, fresh, warnings } from "../weather/outlook";

const risks = { storm: "Thunderstorm", wind: "Strong wind", heat: "Extreme heat", frost: "Frost risk" };

// Reuse the notification feed, including its freshness and mute decisions.
// Never send plot names, reminder notes or identifiers to the assistant.
export function suggestions(plan, weather, alerts) {
  const tomorrow = shift(plan.today, 1);
  const wet = localForecast(weather, plan.now)?.chance >= 70;
  const cards = [];
  const outlook = weather?.outlook;
  if (weather?.location && !/^unknown/i.test(weather.location) && !weather.fallback &&
      fresh(outlook?.time, plan.now) && forecastZone(outlook.zone) && Array.isArray(outlook.hours)) {
    for (const [risk, time] of warnings(outlook.hours.filter(h => Number.isInteger(h?.time)), plan.now)) {
      // Rain already comes through the reminder feed and can be muted there.
      if (risks[risk]) cards.push({ key: risk, time, title: risks[risk], href: "#farm-weather", rank: 0 });
    }
  }
  for (const item of alerts.items) {
    if (item.day > tomorrow || alerts.muted.includes(item.key)) continue;
    const plot = item.id.startsWith("plot-");
    const due = item.day <= plan.today;
    cards.push({
      key: item.key, label: item.label, program: item.program, day: item.day, time: item.time,
      title: plot ? "Scheduled care check" : item.title,
      rain: plot && due && wet,
      href: item.href || "#notifications",
      rank: item.kind === "rain" ? 0 : (due ? 1 : 3) + (["scheme","loan"].includes(item.kind) ? 0 : 1),
    });
  }
  if (!cards.length && !plan.error && plan.plots?.length === 0) {
    cards.push({key: "start", title: "Add a crop to see your first task.", href: "#daily-plan"});
  }
  return cards.sort((a,b) => a.rank - b.rank || (a.rank === 0 ? a.time - b.time : a.day.localeCompare(b.day)));
}
