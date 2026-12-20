import { useState } from "react";
import { Count } from "@/components/common/Motion";
import { plants } from "@/features/home-farming/plants";
import { languages, useLanguage } from "@/i18n/Language";
import Icon from "./LandingIcons";

const services = [
  [
    "shop",
    "How much would it cost to start a small dairy business?",
    [
      "Business idea / What do you want to start?",
      "Estimate my initial costs",
      "Business proposal",
    ],
    "Start a business",
    "Talk through your idea, estimate costs and plan your first steps.",
  ],
  [
    "loan",
    "How can I get a loan to expand my grocery shop?",
    ["Current business status", "Check eligibility", "Required documents"],
    "Find a loan",
    "Compare financing options and learn what documents you may need.",
  ],
  [
    "schemes",
    "Which schemes could help me buy a pump for my farm?",
    ["Find schemes for me", "Eligibility", "Collect the documents"],
    "Government schemes",
    "Find relevant schemes and check who can apply and how.",
  ],
  [
    "support",
    "What if I'd rather talk to a person?",
    ["Call Support", "Speak to a person"],
    "Speak to a person",
    "Get in touch with the support team when you need a conversation.",
  ],
];

export default function QuickActions() {
  const [selected, select] = useState(0);
  const [, question, steps] = services[selected];
  const { t } = useLanguage();
  const [before, after] = t("How can {brand} help you?").split("{brand}");
  return (
    <section
      id="services"
      aria-labelledby="services-title"
      className="landing-services landing-container"
    >
      <div className="landing-stats">
        {[
          [Object.keys(languages).length, "Interface languages"],
          [services.length, "Services"],
          [plants.length, "Offline guides"],
        ].map(([count, label]) => (
          <div key={label}>
            <Count value={count} />
            {t(label)}
          </div>
        ))}
      </div>
      <h2 id="services-title">
        {before}
        <em>{t("Samarth")}</em>
        {after}
      </h2>
      <div className="landing-cards">
        {services.map(([icon, , , title, text], index) => (
          <article
            key={icon}
            data-selected={selected === index}
            style={{ order: index * 2 }}
          >
            <Icon name={icon} />
            <h3>
              <button
                type="button"
                aria-pressed={selected === index}
                aria-controls="service-example"
                onClick={() => select(index)}
              >
                {t(title)}
              </button>
            </h3>
            <p>{t(text)}</p>
          </article>
        ))}
        <div
          id="service-example"
          style={{ "--example-order": selected * 2 + 1 }}
          aria-live="polite"
          aria-atomic="true"
        >
          <p>“{t(question)}”</p>
          <ol>
            {steps.map((step) => (
              <li key={step}>{t(step)}</li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
