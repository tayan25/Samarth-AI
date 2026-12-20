import { useLanguage } from "@/i18n/Language";
import { useEffect, useState } from "react";
import { signOut } from "@/features/auth/services/authService";
export function useNavigation() {
  const { t } = useLanguage();
  const [menu, setMenu] = useState(false);
  const [nav, setNav] = useState(false);
  const [weather, setWeather] = useState(false);
  useEffect(() => {
    if (!menu) return;
    function dismiss(event) {
      if (!event.target.closest("#dashboardMenu, #dashboardMenuBtn"))
        setMenu(false);
    }
    document.addEventListener("click", dismiss);
    return () => document.removeEventListener("click", dismiss);
  }, [menu]);
  async function logout(event) {
    event.preventDefault();
    try {
      const { error } = await signOut();
      if (error) throw error;
    } catch {
      alert(t("Logout failed. Please try again."));
    }
  }
  return { menu, nav, weather, setMenu, setNav, setWeather, logout };
}
