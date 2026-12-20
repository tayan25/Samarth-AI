import { useLanguage } from "@/i18n/Language";
import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "./LandingIcons";

const examples = [
  ["sprout", "Farmers", "Which schemes could help me buy a pump for my farm?"],
  [
    "shop",
    "Small business owners",
    "How can I get a loan to expand my grocery shop?",
  ],
  [
    "voice",
    "New entrepreneurs",
    "How much would it cost to start a small dairy business?",
  ],
  [
    "tool",
    "Self-employed workers",
    "What do I need to start selling my handmade products online?",
  ],
];

export default function Audience() {
  const { t } = useLanguage();
  const [selected, setSelected] = useState(0);
  return (
    <section
      id="audience"
      className="landing-audience"
      aria-labelledby="audience-title"
    >
      <div className="landing-container">
        <h2 id="audience-title">{t("Who is Samarth for?")}</h2>
        <div
          className="audience-options"
          role="group"
          aria-label={t("Choose your occupation to see an example question")}
        >
          {examples.map(([icon, title], index) => (
            <button
              type="button"
              key={title}
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
            >
              <Icon name={icon} />
              {t(title)}
            </button>
          ))}
        </div>
        <div className="audience-example">
          <span className="landing-eyebrow">
            <Icon name="voice" />
            {t("Try asking")}
          </span>
          <div aria-live="polite" aria-atomic="true">
            <blockquote key={selected}>“{t(examples[selected][2])}”</blockquote>
          </div>
          <Link className="audience-link" to="/dashboard">
            {t("Talk to Samarth")} <Icon name="arrow" />
          </Link>
        </div>
      </div>
    </section>
  );
}
