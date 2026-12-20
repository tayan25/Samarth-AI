import {Photo} from "@/access/Preferences";
import { useLanguage } from "@/i18n/Language";
import { Link } from "react-router-dom";
import PhotoSlideshow from "./PhotoSlideshow";
import sowing from "@/assets/images/sowing.jpg";
import paddy from "@/assets/images/paddy.jpg";
import farmland from "@/assets/images/farmland.jpg";
import mustard from "@/assets/images/rural/mustard.jpg";
import village from "@/assets/images/rural/village.jpg";
import hingoli from "@/assets/images/rural/hingoli.jpg";
import AskSamarth from "./AskSamarth";
import Icon from "./LandingIcons";

const slides = [
  [sowing, "Farmer sowing seed"],
  [paddy, "Farmers planting rice"],
  [farmland, "Farmer walking through fields"],
  [mustard, "Farmer in a mustard field"],
  [village, "Village surrounded by rice fields"],
  [hingoli, "Farmer with a cow in Maharashtra"],
];

export default function LandingHero({ onWatch, voice }) {
  const { t } = useLanguage();
  return (
    <section
      id="home"
      className="landing-hero"
      aria-labelledby="landing-heading"
    >
      <PhotoSlideshow slides={slides}>
        {(index, paused) => (
          <div className="farm-slides" data-paused={paused} aria-hidden="true">
            {slides.map(([src], i) => (i === index || (!paused && i === (index + 1) % slides.length)) && (
              <Photo
                key={src}
                data-slide={i}
                loading={i === index ? "eager" : "lazy"}
                className={
                  "landing-fields" + (i === index ? " is-current" : "")
                }
                src={src}
                alt=""
                fetchPriority={i === index ? "high" : "low"}
              />
            ))}
          </div>
        )}
      </PhotoSlideshow>
      <div className="landing-container landing-intro">
        <div className="landing-copy">
          <p className="landing-eyebrow">
            <Icon name="voice" /> {t("Voice-first AI for rural India")}
          </p>
          <h1 id="landing-heading">
            {t("Empowering rural")} <em>{t("entrepreneurs.")}</em>
          </h1>
          <p className="landing-description">
            {t(
              "Get guidance on starting a business, finding loans and applying for government schemes in your own language.",
            )}
          </p>
          <div className="landing-buttons">
            <Link to="/login" className="landing-primary">
              {t("Get started")} <Icon name="arrow" />
            </Link>
            <button
              type="button"
              className="landing-watch"
              onClick={onWatch}
              aria-haspopup="dialog"
            >
              <span>
                <Icon name="play" />
              </span>{" "}
              {t("Watch tutorial")}
            </button>
          </div>
        </div>
        <AskSamarth voice={voice} />
      </div>
    </section>
  );
}
