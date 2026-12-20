import {Photo} from "@/access/Preferences";
import { useLanguage } from "@/i18n/Language";
import { useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useVoice } from "@/features/assistant/hooks/useVoice";
import { Link } from "react-router-dom";
import MainLayout from "@/layouts/MainLayout";
import InstallApp from "@/access/InstallApp";
import Brand from "@/components/common/Brand";
import Icon from "../components/LandingIcons";
import LandingHeader from "../components/LandingHeader";
import LandingHero from "../components/LandingHero";
import QuickActions from "../components/QuickActions";
import tomato from "@/assets/images/home-farming/tomato.jpg";
import StepsSection from "../components/StepsSection";
import Audience from "../components/Audience";
import WhySection from "../components/WhySection";
import TutorialSection from "../components/TutorialSection";
import css from "./LandingPage.css?raw";
import "./LandingBackgrounds.css";

export default function LandingPage() {
  const { t } = useLanguage();
  const user = useAuth();
  const session = useVoice();
  const voice = user ? session : undefined;
  const [watching, setWatching] = useState(false);
  const showTutorial = () => setWatching(true);

  return (
    <MainLayout
      voice={voice}
      title="Samarth AI — Empowering Rural Entrepreneurs"
      css={css}
    >
      <div className="landing">
        <LandingHeader />
        <main>
          <LandingHero voice={voice} onWatch={showTutorial} />
          <QuickActions />
          <section id="home-farming" aria-labelledby="landing-garden-title">
            <Link
              className="landing-garden"
              to={user ? "/home-farming" : "/login?next=home-farming"}
            >
              <Photo src={tomato} alt="" loading="lazy" />
              <div className="landing-container">
                <h2 id="landing-garden-title">{t("Home Farming")}</h2>
                <p>{t("Learn to grow flowers, herbs and vegetables in pots at home.")}</p>
                <span>
                  {t(user ? "Choose a plant" : "Log in")} <Icon name="arrow" />
                </span>
              </div>
            </Link>
          </section>
          <StepsSection onWatch={showTutorial} />
          <Audience />
          <WhySection />
          <section id="install" className="landing-container" aria-labelledby="install-title">
            <img width="92" height="92" src="/samarth-192.png" loading="lazy" alt="" />
            <div>
              <h2 id="install-title">{t("Samarth")} AI</h2>
              <p>{t("Voice needs internet. Read the guides offline.")}</p>
            </div>
            <div className="install-actions"><InstallApp t={t} /></div>
          </section>
          <section className="landing-cta landing-container">
            <div>
              <h2>{t("Ready to take the next step?")}</h2>
              <p>
                {t("Create your Samarth profile and ask your first question.")}
              </p>
            </div>
            <Link to="/login" className="landing-primary">
              {t("Get started")} <Icon name="arrow" />
            </Link>
          </section>
        </main>
        <footer className="landing-footer landing-container">
          <a href="#home" className="brand" aria-label={t("Samarth AI home")}>
            <Brand />
          </a>
          <div className="footer-links">
            <a href="#services">{t("Services")}</a>
            <a href="#home-farming">{t("Home Farming")}</a>
            <a href="#how-it-works">{t("How it works")}</a>
            <a href="#why-samarth">{t("Why Samarth")}</a>
            <Link to="/login">{t("Log in")}</Link>
          </div>
          <p>{t("© 2026 Samarth AI. Built for rural entrepreneurs.")}</p>
          <a href="#home" className="back-to-top">
            {t("Back to top")} <Icon name="up" />
          </a>
        </footer>
        {watching && <TutorialSection onDismiss={() => setWatching(false)} />}
      </div>
    </MainLayout>
  );
}
