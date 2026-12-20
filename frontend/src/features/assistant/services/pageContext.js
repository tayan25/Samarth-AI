// Read only public identifiers and explicit numeric data attributes. Never scrape
// page text, form values, URL parameters, private records or the conversation.
import { fieldContext } from "./fieldContext";
const routes = new Set([
  "dashboard", "home-farming", "start-business", "loan-support",
  "government-schemes", "call-support", "business-chat", "profile",
  "profile-setup", "weather-test", "community", "premium", "partnerships", "revenue",
]);
const sections = [
  "home", "features", "notifications", "applications", "home-farming", "plant-photo",
  "farm-weather", "crop-advisor", "mandi", "farm-ledger", "daily-plan", "services",
  "how-it-works", "stories", "help", "contact", "about", "farmer-benefits",
];
const plants = new Set(["marigold", "tomato", "rose", "mint", "chilli", "brinjal"]);

export function currentPage() {
  if (typeof document === "undefined" || !document.documentElement.classList.contains("samarth-pageAware"))
    return undefined;
  const page = location.pathname.toLowerCase().replace(/^[/]|[/]+$/g, "") || "landing";
  if (!routes.has(page) && page !== "landing") return undefined;
  const info = { page };
  if (page === "government-schemes") {
    const top = document.querySelector(".page-header")?.getBoundingClientRect().bottom || 0;
    info.schemes = [...document.querySelectorAll(".scheme-card[data-scheme]")]
      .filter(card => {
        const box = card.getBoundingClientRect();
        return Math.min(innerHeight, box.bottom) - Math.max(top, box.top) > 48;
      })
      .map(card => card.dataset.scheme)
      .filter(key => ["kisan", "mudra", "svanidhi", "fasal"].includes(key));
  }
  if (page === "dashboard") {
    // Prefer the tool near the reading line. The garden wraps several other tools.
    const top = document.querySelector(".site-header")?.getBoundingClientRect().bottom || 0;
    const bottom = innerHeight - (document.querySelector('.samarth-actions[role="navigation"]')?.offsetHeight || 0);
    const line = top + (bottom - top) * 0.33;
    let best = -Infinity;
    for (const id of [...sections, "quick"]) {
      const node = id === "quick" ? document.querySelector(".farm-hub")
        : id === "home-farming" ? document.querySelector(".garden-scene")
        : document.getElementById(id);
      if (!node) continue;
      const rect = node.getBoundingClientRect();
      const visible = Math.min(bottom,rect.bottom) - Math.max(top,rect.top);
      if (visible <= 0) continue;
      const distance = Math.max(0, rect.top - line, line - rect.bottom);
      const score = Math.min(visible, 240) - distance * 2;
      if (score > best) {
        info.section = id;
        best = score;
      }
    }
    if (info.section === "home") {
      const degrees = Number(document.querySelector(".farm-brief")?.dataset.temperature);
      if (Number.isFinite(degrees)) info.temperatureC = degrees;
    }
    if (info.section === "farm-weather") {
      const values = document.getElementById("farm-weather").dataset;
      if (/^\d{4}-\d{2}-\d{2}$/.test(values.day)) {
        info.day = values.day;
        for (const key of ["lowC","highC","rainPercent"]) {
          if (Number.isFinite(Number(values[key]))) info[key] = Number(values[key]);
        }
      }
    }
  }
  const focused = fieldContext(page);
  if (focused) {
    if (page === "dashboard") return {page, section: focused.scope, field: focused.field};
    return {page, field: focused.field};
  }
  if (page === "home-farming" || info.section === "home-farming") {
    const plant = document.querySelector("[data-guide-plant]")?.dataset.guidePlant;
    if (plants.has(plant)) info.plant = plant;
  }
  return info;
}
