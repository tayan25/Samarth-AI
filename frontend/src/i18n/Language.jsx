import {
  createContext,
  startTransition,
  use,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import "./language.css";
import { ReadingSettings } from "@/access/Preferences";

export const languages = {
  en: { name: "English" },
  as: { name: "অসমীয়া", font: "Bengali" },
  bn: { name: "বাংলা", font: "Bengali" },
  gu: { name: "ગુજરાતી", font: "Gujarati" },
  hi: { name: "हिन्दी", font: "Devanagari" },
  kn: { name: "ಕನ್ನಡ", font: "Kannada" },
  ml: { name: "മലയാളം", font: "Malayalam" },
  mr: { name: "मराठी", font: "Devanagari" },
  mni: { name: "ꯃꯤꯇꯩꯂꯣꯟ (Manipuri)", font: "Meetei Mayek" },
  or: { name: "ଓଡ଼ିଆ", font: "Oriya" },
  pa: { name: "ਪੰਜਾਬੀ", font: "Gurmukhi" },
  ta: { name: "தமிழ்", font: "Tamil" },
  te: { name: "తెలుగు", font: "Telugu" },
};
const catalogs = import.meta.glob("./*.json", { import: "default" });
const loaded = new Map();
const english = {};
function loadCatalog(locale) {
  if (!loaded.has(locale)) {
    loaded.set(locale, catalogs["./" + locale + ".json"]());
  }
  return loaded.get(locale);
}
const storageKey = "samarth.language";
const LanguageContext = createContext(null);
export function useLanguage() {
  return useContext(LanguageContext);
}
function initialLanguage() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (Object.hasOwn(languages, saved)) return saved;
  } catch {
    /* Storage may be blocked. */
  }
  return "en";
}

export function LanguageProvider({ children }) {
  const [locale, setLocale] = useState(initialLanguage);
  const messages = locale === "en" ? english : use(loadCatalog(locale));
  const value = useMemo(() => {
    function t(text) {
      if (typeof text !== "string") return text;
      const key = text.trim();
      return Object.hasOwn(messages, key)
        ? text.replace(key, () => messages[key])
        : text;
    }
    return { locale, setLocale, t };
  }, [locale, messages]);
  useLayoutEffect(() => {
    if (locale === "en") return;
    // Native validation otherwise follows the browser language, not the app.
    const fields = new Set();
    function invalid({ target }) {
      if (!target.validity || !target.setCustomValidity) return;
      target.setCustomValidity(
        value.t(
          target.validity.valueMissing ? "Required field" : "Check this value",
        ),
      );
      fields.add(target);
    }
    function reset({ target }) {
      if (fields.delete(target)) target.setCustomValidity("");
    }
    document.addEventListener("invalid", invalid, true);
    document.addEventListener("input", reset, true);
    document.addEventListener("change", reset, true);
    return () => {
      document.removeEventListener("invalid", invalid, true);
      document.removeEventListener("input", reset, true);
      document.removeEventListener("change", reset, true);
      fields.forEach((field) => field.setCustomValidity(""));
    };
  }, [locale, value]);
  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    if (locale === "en")
      document.documentElement.style.removeProperty("--script");
    else
      document.documentElement.style.setProperty(
        "--script",
        '"Noto Sans ' + languages[locale].font + '", "Nirmala UI", sans-serif',
      );
    try {
      localStorage.setItem(storageKey, locale);
    } catch {
      /* Keep the current tab working. */
    }
  }, [locale]);
  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function LanguagePicker() {
  const { locale, setLocale, t } = useLanguage();
  return (
    <>
      {" "}
      <ReadingSettings t={t} />{" "}
      <label
        className="language-picker"
        title={t("Language") + " - " + languages[locale].name}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <circle cx="12" cy="12" r="10" />
          <ellipse cx="12" cy="12" rx="4.5" ry="10" />
          <path d="M2 12h20" />
        </svg>
        <span aria-hidden="true">{locale.toUpperCase()}</span>
        <select
          aria-label={t("Language")}
          value={locale}
          onChange={(e) => {
            const next = e.target.value;
            startTransition(() => setLocale(next));
          }}
        >
          {Object.entries(languages).map(([code, { name }]) => (
            <option key={code} lang={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
