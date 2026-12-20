import { plants } from "@/features/home-farming/plants";

// Build from the bundled catalog alone. No DOM snapshots, user text or session fields.
function escapeText(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
export function reader(plant, locale, t, large, theme = "system", contrast) {
  const night = "body{background:#0e201c;color:#faf5e7}a{background:#25423a}";
  const label = (key) => escapeText(t(key));
  return `<!doctype html><html lang="${escapeText(locale)}"><meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <title>${label(plant.name)} · Samarth AI</title>
 <style>body{background:#f8f4e9;color:#163e34;margin:auto;padding:1.25rem;max-width:42rem;font:${large ? "1.35" : "1.1"}rem/1.65 system-ui;overflow-wrap:anywhere}
 nav{display:flex;flex-wrap:wrap;gap:.5rem}a{padding:.6rem 1rem;background:#e7e2cf;border-radius:2rem;color:inherit}a[aria-current]{background:#1f4b3f;color:white}a:focus-visible{outline:3px solid #ba6900}
 ${theme === "dark" ? night : theme === "system" ? "@media(prefers-color-scheme:dark){" + night + "}" : ""}${contrast ? "body{font-weight:600}a{outline:2px solid currentColor;text-decoration:underline}" : ""}</style>
 <main><strong>Samarth AI · ${label("Offline")}</strong>
 <a href="/">${label("Home")}</a>
 <p>${label("Voice needs internet. Read the guides offline.")}</p>
 <nav aria-label="${label("Choose a plant")}">${plants.map((p) => `<a href="/home-farming?plant=${p.id}" ${p === plant ? 'aria-current="page"' : ""}>${label(p.name)}</a>`).join("")}</nav>
 <h1>${label(plant.name)}</h1><p>${label(plant.story)}</p>
 <h2>${label("Getting started")}</h2><p>${label(plant.start)}</p>
 <h2>${label("Care and harvest")}</h2><p>${label(plant.care)}</p>
 </main></html>`;
}
let queue = Promise.resolve();
export function saveGuides(locale, t, large, theme, contrast) {
  queue = queue
    .catch(() => {})
    .then(async () => {
      await navigator.serviceWorker.register("/guides-sw.js");
      await navigator.serviceWorker.ready;
      const cache = await caches.open("samarth-public-guides-v1");
      const headers = {
        "X-Samarth-Reminder": encodeURIComponent(t("Farm tasks or application reminders are due.")),
        "Content-Type": "text/html;charset=UTF-8",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
      };
      await Promise.all(
        [...plants, null].map((p) =>
          cache.put(
            "/offline-reader/" + (p?.id || "index"),
            new Response(reader(p || plants[0], locale, t, large, theme, contrast), { headers }),
          ),
        ),
      );
    });
  return queue;
}
