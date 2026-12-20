import {Photo} from "@/access/Preferences";
import { useLanguage } from "@/i18n/Language";
import poster from "@/assets/images/harvest.jpg";
import Icon from "./LandingIcons";

const steps = [
  [
    "Create your profile",
    "Sign in and tell Samarth a little about your work and where you live.",
  ],
  [
    "Ask in your own words",
    "Speak or type a question about your business, a loan or a government scheme.",
  ],
  [
    "Plan your next step",
    "Review the options, documents and steps that fit your situation.",
  ],
];

export default function StepsSection({ onWatch }) {
  const { t } = useLanguage();
  return (
    <section
      id="how-it-works"
      className="landing-steps"
      aria-labelledby="steps-title"
    >
      <div className="landing-container">
        <div>
          <h2 id="steps-title">{t("How it works")}</h2>
          <ol>
            {steps.map(([title, text], index) => (
              <li key={title}>
                <span aria-hidden="true">{index + 1}</span>
                <div>
                  <h3>{t(title)}</h3>
                  <p>{t(text)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <button
          type="button"
          className="landing-poster"
          onClick={onWatch}
          aria-haspopup="dialog"
        >
          <Photo src={poster} alt="" width="1586" height="992" loading="lazy" />
          <span className="poster-play">
            <Icon name="play" />
          </span>
          <span className="poster-caption">
            {t("Watch the Samarth tutorial")}
          </span>
        </button>
      </div>
    </section>
  );
}
