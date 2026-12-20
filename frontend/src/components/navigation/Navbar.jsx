import { LanguagePicker, useLanguage } from "@/i18n/Language";
import Brand from "@/components/common/Brand";
import { Link } from "react-router-dom";
import { useNavigation } from "@/hooks/useNavigation";
import WeatherCard from "@/features/weather/components/WeatherCard";
import { fresh } from "@/features/weather/outlook";
export default function Navbar({data,now}) {
  const { t } = useLanguage();
  const { menu, nav, weather, setMenu, setNav, setWeather, logout } =
    useNavigation();
  return (
    <header className="site-header" id="top">
      <div className="wrap header-inner">
        <a href="#top" className="brand">
          <Brand />
        </a>
        <nav
          className={nav ? "main-nav open" : "main-nav"}
          id="mainNav"
          onClick={() => setNav(false)}
        >
          <a href="#about">{t("About")}</a>
          <a href="#how-it-works">{t("How it Works")}</a>
          <a href="#services">{t("Services")}</a>
          <a href="#stories">{t("Stories")}</a>
          <a href="#help">{t("Help")}</a>
          <a href="#contact">{t("Contact Us")}</a>
        </nav>
        <div className="header-actions">
          <button
            className="pill-btn weather-toggle"
            id="weatherToggle"
            aria-label={t("Local weather")}
            aria-expanded={weather}
            aria-controls="weatherCard"
            onClick={() => setWeather(!weather)}
          >
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M7 17.5A4.5 4.5 0 0 1 8 8.6a5.5 5.5 0 0 1 10.6 1.8A4 4 0 0 1 18 18H7.5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="weather-mini">
              {data && !data.fallback && fresh(data.forecast?.time,now)
                ? data.temperature + "°C · " + t(data.location.split(",")[0])
                : t("Local weather")}
            </span>
          </button>
          <a href="#home" className="cta-btn" aria-label={t("Talk to Samarth")}>
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Z"
                stroke="currentColor"
                strokeWidth="1.7"
              />
              <path
                d="M19 11a7 7 0 0 1-14 0M12 18v3"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>{" "}
            <span>{t("Talk to Samarth")}</span>
          </a>
          <LanguagePicker />
          <button
            className="dashboard-menu-btn"
            id="dashboardMenuBtn"
            aria-label={t("Open dashboard menu")}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
          <div
            className={menu ? "dashboard-menu active" : "dashboard-menu"}
            id="dashboardMenu"
          >
            <Link to="/profile" className="dashboard-menu-item">
              <span className="menu-item-icon">👤</span>
              <span>{t("My Profile")}</span>
            </Link>
            <Link to="/community" className="dashboard-menu-item">
              <span aria-hidden="true" className="menu-item-icon">◎</span>
              <span>{t("Farmer community")}</span>
            </Link>
            <Link to="/premium" className="dashboard-menu-item">
              <span className="menu-item-icon">⭐</span>
              <span>{t("Premium")}</span>
            </Link>
            <Link to="/partnerships" className="dashboard-menu-item">
              <span className="menu-item-icon">🤝</span>
              <span>{t("Partnerships")}</span>
            </Link>
            <Link to="/revenue" className="dashboard-menu-item">
              <span className="menu-item-icon">💼</span>
              <span>{t("Revenue Model")}</span>
            </Link>
            <a
              href="#"
              className="dashboard-menu-item"
              id="logoutMenuItem"
              onClick={logout}
            >
              <span className="menu-item-icon">↪</span>
              <span>{t("Logout")}</span>
            </a>
          </div>
          <button
            className="nav-toggle"
            id="navToggle"
            aria-label={t("Open menu")}
            aria-expanded={nav}
            onClick={() => setNav(!nav)}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </div>
      <WeatherCard open={weather} data={data} now={now} close={()=>setWeather(false)} />
    </header>
  );
}
