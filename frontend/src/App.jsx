import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import { Activity } from "@/features/team/Team";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider, useLanguage } from "./i18n/Language";
import { usePreferences } from "./access/Preferences";
import { saveGuides } from "./access/guides";
import { useEffect } from "react";

function PrepareGuides() {
  const { locale, t } = useLanguage();
  const { large, theme, contrast } = usePreferences();
  useEffect(() => {
    saveGuides(locale, t, large, theme, contrast).catch(() => {});
  }, [locale, t, large, theme, contrast]);
  return null;
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <LanguageProvider>
          <PrepareGuides />
          <Activity><AppRoutes /></Activity>
        </LanguageProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
