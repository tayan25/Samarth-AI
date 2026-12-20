import {
  createContext,
  useContext,
  useState,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
} from "react";
import "./access.css";
import "./theme.css";
import InstallApp from "./InstallApp";

const Preferences = createContext(null);
export function usePreferences() {
  return useContext(Preferences);
}
function initial() {
  try {
    const theme = localStorage.getItem("samarth.theme");
    return {
      theme: ["light", "dark"].includes(theme) ? theme : "system",
      contrast: localStorage.getItem("samarth.contrast") === "true",
      pageAware: localStorage.getItem("samarth.pageAware") !== "false",
      lite: localStorage.getItem("samarth.still") === "true" ||
        (localStorage.getItem("samarth.lite") ?? String(navigator.connection?.saveData)) === "true",
      large: localStorage.getItem("samarth.large") === "true",
    };
  } catch {
    return { lite: false, large: false, contrast: false, pageAware: true, theme: "system" };
  }
}
export function PreferencesProvider({ children }) {
  const [prefs, set] = useState(initial);
  useInsertionEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = prefs.theme === "system" ? media.matches : prefs.theme === "dark";
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      document.querySelector('meta[name="theme-color"]')?.setAttribute(
        "content", dark ? "#10231f" : "#1f4b3f",
      );
    };
    apply();
    if (prefs.theme !== "system") return;
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [prefs.theme]);
  // Apply before page layout effects trigger style resolution and photo downloads.
  useInsertionEffect(() => {
    for (const [key, on] of Object.entries(prefs)) {
      if (key !== "theme") document.documentElement.classList.toggle("samarth-" + key, on);
      try {
        localStorage.setItem("samarth." + key, String(on));
        if (key === "lite") localStorage.removeItem("samarth.still");
      } catch {
        /* session only */
      }
    }
  }, [prefs]);
  return (
    <Preferences.Provider value={{ ...prefs, set }}>
      {children}
    </Preferences.Provider>
  );
}
const originals = import.meta.glob("../assets/images/**/*.jpg", {eager:true, import:"default"});
const sizes = import.meta.glob("../assets/optimized/**/*.webp", {eager:true, import:"default"});
const variants = new Map(Object.entries(originals).map(([path, src]) => {
  const base = path.replace("/images/", "/optimized/").slice(0,-4);
  return [src, [640,1280,1920].flatMap(width => {
    const url = sizes[base + "-" + width + ".webp"];
    return url ? [url + " " + width + "w"] : [];
  }).join(", ")];
}));
export function Photo(props) {
  const { lite } = usePreferences();
  return lite ? null : <img decoding="async" loading="lazy" srcSet={variants.get(props.src) || undefined} {...props} />;
}
export function ReadingSettings({ t }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    if (open) dialog.current.showModal();
  }, [open]);
  const { lite, large, contrast, pageAware, theme, set } = usePreferences();
  return (
    <>
      <button
        type="button"
        className="reading-button"
        aria-haspopup="dialog"
        aria-label={t("Reading settings")}
        title={t("Reading settings")}
        onClick={() => setOpen(true)}
      >
        <svg
          aria-hidden="true"
          width="21"
          height="21"
          viewBox="0 0 24 24"
          stroke="currentColor"
          fill="none"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path d="M3 7h4m4 0h10M3 17h10m4 0h4" />
          <circle cx="9" cy="7" r="2.5" />
          <circle cx="15" cy="17" r="2.5" />
        </svg>
      </button>
      {open && (
        <dialog
          onClose={() => setOpen(false)}
          className="reading-panel"
          ref={dialog}
          aria-label={t("Reading settings")}
        >
          <h2>{t("Reading settings")}</h2>
          {[
            ["lite", lite, "Data Saver"],
            ["large", large, "Large text"],
            ["contrast", contrast, "High contrast"],
            ["pageAware", pageAware, "Use current page for answers"],
          ].map(([key, on, label]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={on}
                onChange={() => set((prev) => ({ ...prev, [key]: !prev[key] }))}
              />
              {t(label)}
            </label>
          ))}
          <fieldset className="theme-choice">
            <legend>{t("Theme")}</legend>
            {["Light", "Dark", "System"].map((label) => {
              const value = label.toLowerCase();
              return (
                <label key={value}>
                  <input type="radio" name="theme" value={value}
                    checked={theme === value}
                    onChange={() => set(prev => ({ ...prev, theme: value }))} />
                  {t(label)}
                </label>
              );
            })}
          </fieldset>
          <InstallApp t={t}/>
          <button type="button" onClick={() => dialog.current.close()}>
            {t("Done")}
          </button>
        </dialog>
      )}
    </>
  );
}
