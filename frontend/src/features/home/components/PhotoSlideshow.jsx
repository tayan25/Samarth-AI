import { usePreferences } from "@/access/Preferences";
import { useLanguage } from "@/i18n/Language";
import { useState, useEffect } from "react";
export default function PhotoSlideshow({ slides, children }) {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [manualPause, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const { lite } = usePreferences();
  const paused = lite || manualPause;
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPaused(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => setIndex((index + 1) % slides.length), 6000);
    return () => clearTimeout(timer);
  }, [index, paused, slides.length]);
  return (
    <>
      {children(index, paused)}{" "}
      <div
        className="farm-controls"
        role="group"
        aria-label={t("Farm photographs")}
      >
        {slides.map(([src, label], i) => (
          <button
            type="button"
            key={src}
            aria-label={t(label)}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            <span />
          </button>
        ))}
        <button
          type="button"
          hidden={lite}
          aria-label={t(paused ? "Play slideshow" : "Pause slideshow")}
          onClick={() => setPaused(!paused)}
        >
          <svg
            viewBox="0 0 16 16"
            width="14"
            height="14"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              d={paused ? "M4 2L14 8L4 14Z" : "M3 2h3v12H3zm7 0h3v12h-3z"}
            />
          </svg>
        </button>
      </div>
    </>
  );
}
