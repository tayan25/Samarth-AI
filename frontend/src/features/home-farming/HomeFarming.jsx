import { Photo, usePreferences } from "@/access/Preferences";
import { saveGuides } from "@/access/guides";
import PlantPhoto from "@/features/plant-photo/PlantPhoto";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useLanguage } from "@/i18n/Language";
import MainLayout from "@/layouts/MainLayout";
import PageHeader from "@/components/navigation/PageHeader";
import { plants } from "./plants";
import { useAuth } from "@/features/auth/hooks/useAuth";
import "./HomeFarming.css";

export function GardenStories({ children }) {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [manualPause, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [reading, setReading] = useState(false);
  const plant = plants[index];
  const { lite } = usePreferences();
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const pause = () => { if (media.matches) setPaused(true); };
    media.addEventListener("change", pause);
    return () => media.removeEventListener("change", pause);
  }, []);
  const paused = lite || manualPause;
  useEffect(() => {
    if (paused || reading) return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % plants.length),
      8500,
    );
    return () => clearInterval(timer);
  }, [paused, reading]);
  function choose(i) {
    setPaused(true);
    setIndex((i + plants.length) % plants.length);
  }
  return (
    <section id="home-farming" className="garden" aria-labelledby="garden-name">
      <div className="wrap">
        <div className="garden-bar">
          <h2 className="section-title" id="garden-name">
            {t("Home Farming")}
          </h2>
          <div className="garden-tools">
            <button
              aria-label={t("Previous plant")}
              onClick={() => choose(index - 1)}
            >
              ←
            </button>
            <button
              hidden={lite}
              aria-label={t(paused ? "Play stories" : "Pause stories")}
              onClick={() => setPaused(!paused)}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  d={paused ? "M5 3L17 10L5 17Z" : "M5 3h3v14H5zM12 3h3v14h-3z"}
                />
              </svg>
            </button>
            <button
              aria-label={t("Next plant")}
              onClick={() => choose(index + 1)}
            >
              →
            </button>
          </div>
        </div>
        <Link
          className="garden-scene"
          data-guide-plant={plant.id}
          data-paused={paused || reading}
          to={"/home-farming?plant=" + plant.id}
          onFocus={() => setReading(true)}
          onBlur={() => setReading(false)}
        >
          {plants.map((p, i) => i === index && (
            <Photo
              key={p.id}
              src={p.photo}
              loading="lazy"
              alt=""
              className={index === i ? "garden-visible" : ""}
            />
          ))}
          <div className="garden-copy" aria-live={paused ? "polite" : "off"}>
            <span className="garden-count">
              0{index + 1} / 0{plants.length}
            </span>
            <h3>{t(plant.name)}</h3>
            <p>{t(plant.story)}</p>
            <span className="garden-link">
              {t("Grow this at home")} <span aria-hidden="true">↗</span>
            </span>
          </div>
        </Link>
        <div className="garden-dots">
          {plants.map((p, i) => (
            <button
              key={p.id}
              aria-label={t(p.name)}
              aria-pressed={index === i}
              onClick={() => choose(i)}
            />
          ))}
        </div>
        {children}
      </div>
    </section>
  );
}

export default function HomeFarming() {
  const user = useAuth();
  const { t, locale } = useLanguage();
  const { large, theme, contrast } = usePreferences();
  const [saved, setSaved] = useState(null);
  useEffect(() => {
    let active = true;
    saveGuides(locale, t, large, theme, contrast).then(
      () => {
        if (active) setSaved(locale);
      },
      () => {
        if (active) setSaved(null);
      },
    );
    return () => {
      active = false;
    };
  }, [locale, t, large, theme, contrast]);
  const [params] = useSearchParams();
  const plant = plants.find((p) => p.id === params.get("plant")) || plants[0];
  return (
    <MainLayout title="Home Farming">
      <PageHeader />
      <main className="garden-page wrap">
        <h1>{t("Home Farming")}</h1>
        <p role="status">
          {saved === locale &&
            t("Voice needs internet. Read the guides offline.")}
        </p>
        <nav className="garden-picker" aria-label={t("Choose a plant")}>
          {plants.map((p) => (
            <Link
              key={p.id}
              to={"?plant=" + p.id}
              replace
              aria-current={p === plant ? "page" : undefined}
            >
              <Photo alt="" sizes="80px" src={p.photo} />
              {t(p.name)}
            </Link>
          ))}
        </nav>
        <article className="garden-guide" data-guide-plant={plant.id} aria-live="polite">
          <Photo src={plant.photo} alt={t(plant.name)} />
          <div>
            <h2 className="section-title">{t(plant.name)}</h2>
            <p>{t(plant.story)}</p>
            <h3>{t("Getting started")}</h3>
            <p>{t(plant.start)}</p>
            <h3>{t("Care and harvest")}</h3>
            <p>{t(plant.care)}</p>
            {user && (
              <Link
                className="plan-guide-link"
                to={"/dashboard?plant=" + plant.id + "#daily-plan"}
              >
                {t("Add to my plan")} ↗
              </Link>
            )}
          </div>
        </article>
        {user && <PlantPhoto key={plant.id} crop={t(plant.name)} />}
        <Link className="garden-return" to="/dashboard#home-farming">
          ← {t("Back to Home Farming")}
        </Link>
      </main>
    </MainLayout>
  );
}
