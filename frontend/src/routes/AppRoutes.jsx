import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import Memories from "@/features/profile/pages/Memories";
import Team from "@/features/team/Team";
import Community from "@/features/community/Community";
import NotFoundPage from "./NotFoundPage";
import LandingPage from "@/features/home/pages/LandingPage";
import HomePage from "@/features/home/pages/HomePage";
import HomeFarming from "@/features/home-farming/HomeFarming";
import WeatherTestPage from "@/features/weather/pages/WeatherTestPage";
import BusinessChatPage from "@/features/business/pages/BusinessChatPage";
import CallSupportPage from "@/features/support/pages/CallSupportPage";
import GovernmentSchemesPage from "@/features/schemes/pages/GovernmentSchemesPage";
import LoanSupportPage from "@/features/loans/pages/LoanSupportPage";
import LoginPage from "@/features/auth/pages/LoginPage";
import PartnershipsPage from "@/features/partnerships/pages/PartnershipsPage";
import PremiumPage from "@/features/premium/pages/PremiumPage";
import ProfileSetupPage from "@/features/profile/pages/ProfileSetupPage";
import ProfilePage from "@/features/profile/pages/ProfilePage";
import RevenuePage from "@/features/business/pages/RevenuePage";
import StartBusinessPage from "@/features/business/pages/StartBusinessPage";
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/memories" element={<ProtectedRoute><Memories /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute><Team /></ProtectedRoute>} />
      <Route path="/community" element={<ProtectedRoute><Community /></ProtectedRoute>} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <HomePage />
          </ProtectedRoute>
        }
      />
      <Route path="/weather-test" element={<WeatherTestPage />} />
      <Route path="/home-farming" element={<HomeFarming />} />
      <Route
        path="/business-chat"
        element={
          <ProtectedRoute login="/login?next=business-chat">
            <BusinessChatPage />
          </ProtectedRoute>
        }
      />
      <Route path="/call-support" element={<CallSupportPage />} />
      <Route path="/government-schemes" element={<GovernmentSchemesPage />} />
      <Route path="/loan-support" element={<LoanSupportPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/partnerships" element={<PartnershipsPage />} />
      <Route path="/premium" element={<PremiumPage />} />
      <Route
        path="/profile-setup"
        element={
          <ProtectedRoute>
            <ProfileSetupPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route path="/revenue" element={<RevenuePage />} />
      <Route path="/start-business" element={<StartBusinessPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
