import { expect, test } from "vitest";
import { destination } from "../src/features/assistant/services/voiceNavigation";
import { tools } from "../src/features/home/tools";

const match = (s) => destination(s, "/dashboard", true)?.to;
test("every translated voice hint opens the forecast", () => {
  const catalogs = import.meta.glob("../src/i18n/*.json", { eager: true, import: "default" });
  expect(Object.keys(catalogs).length).toBeGreaterThanOrEqual(12);
  for (const [file, labels] of Object.entries(catalogs)) {
    const command = labels["Try saying “Open weather”"].split("“")[1].split("”")[0];
    expect(destination(command, "/dashboard", true, key => labels[key] || key)?.to, file).toBe("/dashboard#farm-weather");
  }
});
test("every dashboard shortcut can be opened by its label", () => {
  for (const [url, , name] of tools(x => x)) {
    expect(match("Please open " + name + ".")).toBe(url.startsWith("#") ? "/dashboard" + url : url);
  }
  expect(match("মৌসম খুলুন।")).toBe("/dashboard#farm-weather");
  expect(match("मौसम खोलो")).toBe("/dashboard#farm-weather");
  expect(match("Take me to my profile")).toBe("/profile");
});
test("requests stay inside the appropriate public or signed-in routes", () => {
  for (const text of ["weather", "Open weather and loans", "How do I open loans?", "Open https://example.org", "Open /admin", "Delete expenses", "Don't open loans"]) {
    expect(match(text)).toBeUndefined();
  }
  expect(destination("open loans", "/", false)).toBeUndefined();
  expect(destination("open services", "/", false).to).toBe("/#services");
});
