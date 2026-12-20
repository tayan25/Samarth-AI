import MainLayout from "@/layouts/MainLayout";
import { Rating } from "@/features/team/Team";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useLanguage } from "@/i18n/Language";
import Notifications, { useDashboardAlerts } from "@/features/notifications/Notifications";
import { FarmOverview, Shortcuts } from "../components/FarmOverview";
import { useVoice } from "@/features/assistant/hooks/useVoice";
import PlanReview from "@/features/assistant/components/PlanReview";
import "./RuralBackgrounds.css";
import "./SupportBackgrounds.css";
import "../farm-tools.css";

import Navbar from "@/components/navigation/Navbar";
import Applications from "@/features/applications/Applications";
import PlantPhoto from "@/features/plant-photo/PlantPhoto";
import Pilot from "@/features/pilot/Pilot";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useWeather } from "@/features/weather/hooks/useWeather";
import FarmForecast from "@/features/weather/components/FarmForecast";
import Mandi from "@/features/mandi/Mandi";
import Ledger from "@/features/ledger/Ledger";
import CropAdvisor from "@/features/crops/CropAdvisor";
import { usePlan } from "@/features/daily-plan/usePlan";
import DailyPlan, { PlanReminder } from "@/features/daily-plan/DailyPlan";
import HeroSection from "@/features/home/components/HeroSection";
import FeatureGrid from "@/features/home/components/FeatureGrid";
import { GardenStories } from "@/features/home-farming/HomeFarming";
import HowItWorks from "@/features/home/components/HowItWorks";
import Services from "@/features/home/components/Services";
import FarmerBenefits from "@/features/home/components/FarmerBenefits";
import Stories from "@/features/home/components/Stories";
import About from "@/features/home/components/About";
import Help from "@/features/home/components/Help";
import Contact from "@/features/home/components/Contact";
import Footer from "@/components/common/Footer";
export default function HomePage() {
  const user = useAuth();
  return <Dashboard key={user.id} owner={user.id} />;
}
function Dashboard({ owner }) {
  const {t}=useLanguage();
  const [applications, setApplications] = useState(undefined);
  const weather = useWeather();
  const plan = usePlan(owner);
  const [review, setReview] = useState(null);
  const [pastOrb, setPastOrb] = useState(false);
  const voice = useVoice(undefined, undefined, setReview);
  const alerts = useDashboardAlerts(owner, plan, weather, applications);
  return (
    <MainLayout
      voice={voice}
      onPassOrb={setPastOrb}
      title="Samarth AI — Your Voice-First Companion for Farming & Rural Business"
    >
      <Navbar data={weather} now={plan.now} />
      {review && <PlanReview initial={review} plan={plan} close={() => setReview(null)} />}
      <PlanReminder plan={plan} />
      <HeroSection voice={voice} pastOrb={pastOrb}>
        {ask => <FarmOverview plan={plan} weather={weather} alerts={alerts} applications={applications} ask={ask} />}
      </HeroSection>
      <Shortcuts owner={owner} />
      <Notifications alerts={alerts} plan={plan} weather={weather} applications={applications} />
      <Pilot />
      <Rating />
      <FeatureGrid />
      <div className="wrap">
        <Link to="/community" className="community-link">
          <span><strong>{t("Farmer community")}</strong>
          {t("Ask a question, share a success story or help another farmer.")}</span>
          <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <Applications onUpdate={setApplications} />
      <GardenStories>
        <PlantPhoto />
        <FarmForecast weather={weather} plan={plan} voice={voice} />
        <CropAdvisor />
        <Mandi />
        <Ledger owner={owner} today={plan.today} voice={voice} />
        <DailyPlan plan={plan} weather={weather} />
      </GardenStories>
      <HowItWorks />
      <Services />
      <FarmerBenefits />
      <Stories />
      <About />
      <Help />
      <Contact />
      <Footer />
    </MainLayout>
  );
}
