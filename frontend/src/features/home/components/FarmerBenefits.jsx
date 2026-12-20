import {Photo} from "@/access/Preferences";
import { useLanguage } from "@/i18n/Language";
import PhotoSlideshow from "./PhotoSlideshow";
import nursery from "@/assets/images/nursery.jpg";
import planting from "@/assets/images/planting.jpg";
import oxen from "@/assets/images/oxen.jpg";
import "./FarmerBenefits.css";

const slides = [
  [
    nursery,
    "Government schemes",
    "Need a new irrigation pump? Ask Samarth which schemes could help cover the cost.",
  ],
  [
    planting,
    "Local weather",
    "Before you head to the field, ask Samarth when rain is likely in your village.",
  ],
  [
    oxen,
    "Farm loans",
    "Planning to buy farm equipment? Samarth can help you compare loans and prepare your documents.",
  ],
];

export default function FarmerBenefits() {
  const { t } = useLanguage();
  return (
    <section
      id="farmer-benefits"
      className="farmer-benefits"
      aria-labelledby="farmer-heading"
      aria-roledescription={t("carousel")}
    >
      <h2 id="farmer-heading" className="eyebrow">
        {t("Samarth for farmers")}
      </h2>
      <PhotoSlideshow slides={slides}>
        {(index, paused) => (
          <>
            <div className="benefit-photos" data-paused={paused} aria-hidden="true">
              {slides.map(([photo], i) => i === index && (
                <Photo
                  key={photo}
                  src={photo} data-slide={i} sizes="(max-width: 700px) 100vw, 57vw"
                  alt=""
                  loading="lazy"
                  className={index === i ? "is-current" : ""}
                />
              ))}
            </div>
            <div
              className="benefit-quotes"
              aria-live={paused ? "polite" : "off"}
            >
              {slides.map(([photo, , quote], i) => (
                <p key={photo} aria-hidden={index !== i}>
                  “{t(quote)}”
                </p>
              ))}
            </div>
          </>
        )}
      </PhotoSlideshow>
    </section>
  );
}
