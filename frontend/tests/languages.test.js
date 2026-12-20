import { describe, it, expect } from "vitest";
import { languages } from "@/i18n/Language";
import { conversationConfig } from "@/features/business/services/conversationConfig";

const sources = import.meta.glob("../src/**/*.{js,jsx}", {
  eager: true,
  query: "?raw",
  import: "default",
});
const sourceKeys = new Set();
for (const source of Object.values(sources)) {
  for (const match of source.matchAll(
    /\bt\(\s*("(?:\\.|[^"\\])*")|<MainLayout\s+[^>]*?title=("[^"]+")/g,
  )) {
    sourceKeys.add(JSON.parse(match[1] || match[2]).trim());
  }
}
for (const intent of ["start_business", "government_schemes", "loan_support"]) {
  const config = conversationConfig({ intent });
  for (const key of [
    config.title,
    config.subtitle,
    config.heading,
    config.welcome,
    ...config.questions.flat(),
  ])
    sourceKeys.add(key);
}
const catalogs = import.meta.glob("../src/i18n/*.json", {
  eager: true,
  import: "default",
});
for (const locale of Object.keys(languages)) {
  if (locale === "en") continue;
  const messages = catalogs["../src/i18n/" + locale + ".json"];
  describe(locale, () => {
    it("includes all registered messages and UI strings", () => {
      expect(Object.keys(messages).sort()).toEqual(
        Object.keys(catalogs["../src/i18n/bn.json"]).sort(),
      );
      expect([...sourceKeys].filter((key) => !messages[key])).toEqual([]);
    });
    it("keeps placeholders and translated text intact", () => {
      const slots = (text) => (text.match(/\{\w+\}/g) || []).sort();
      for (const [key, value] of Object.entries(messages)) {
        expect(value.trim(), key).not.toMatch(/^$|\?{3}|\uFFFD/);
        expect(slots(value), key).toEqual(slots(key));
      }
    });
  });
}
