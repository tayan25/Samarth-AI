import { useLanguage } from "@/i18n/Language";
import ProblemSection from "./ProblemSection";
import SolutionSection from "./SolutionSection";

const reasons = [
  [
    "You can use your voice",
    "Tap Ask Samarth, sign in and speak in the language you’re comfortable with. You can also type in the business chat.",
  ],
  [
    "Advice starts with your situation",
    "Your profile and the details you share help Samarth tailor suggestions to your location, work and business goals.",
  ],
  [
    "Designed for rural India",
    "Ask about the realities of running a farm, a shop or a small enterprise in India, including government support and financing.",
  ],
  [
    "Human support is available",
    "If you want to discuss your question with a person, choose Call Support on the dashboard to contact the team.",
  ],
];

export default function WhySection() {
  const { t } = useLanguage();
  return (
    <section
      id="why-samarth"
      className="landing-why landing-container"
      aria-labelledby="why-title"
    >
      <div>
        <h2 id="why-title">{t("Why Samarth?")}</h2>
        <ProblemSection />
        <SolutionSection />
      </div>
      <div className="landing-reasons">
        {reasons.map(([title, text], i) => (
          <details name="benefits" key={title} open={i === 0}>
            <summary>{t(title)}</summary>
            <p>{t(text)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
