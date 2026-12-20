import { LanguagePicker, useLanguage } from "@/i18n/Language";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Brand from "@/components/common/Brand";
import Icon from "./LandingIcons";

const sections = [
  ["home", "Home"],
  ["services", "Services"],
  ["how-it-works", "How it works"],
  ["audience", "Who it’s for"],
  ["install", "Install Samarth AI"],
];

export default function LandingHeader() {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState("home");
  const header = useRef(null);
  const toggle = useRef(null);

  useEffect(() => {
    const targets = sections.map(([id]) => document.getElementById(id));
    const track = () => {
      const current =
        window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 2 ||
        targets.at(-1).getBoundingClientRect().bottom <= window.innerHeight
          ? targets.at(-1)
          : targets.findLast(
              (target) =>
                target.getBoundingClientRect().top <= window.innerHeight * 0.32,
            );
      setActive(current?.id ?? "home");
    };
    track();
    window.addEventListener("scroll", track, { passive: true });
    return () => window.removeEventListener("scroll", track);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    function dismiss(event) {
      if (!header.current.contains(event.target)) setExpanded(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [expanded]);

  return (
    <header
      className="landing-header"
      ref={header}
      onKeyDown={(event) => {
        if (event.key === "Escape" && expanded) {
          setExpanded(false);
          toggle.current.focus();
        }
      }}
    >
      <div className="landing-container landing-bar">
        <a
          href="#home"
          className="brand"
          aria-label={t("Samarth AI home")}
          onClick={() => setExpanded(false)}
        >
          <Brand />
        </a>
        <button
          ref={toggle}
          type="button"
          className="landing-toggle"
          aria-expanded={expanded}
          aria-label={t(expanded ? "Close menu" : "Open menu")}
          aria-controls="landing-nav"
          onClick={() => setExpanded(!expanded)}
        >
          <Icon name={expanded ? "close" : "menu"} />
        </button>
        <nav
          id="landing-nav"
          aria-label={t("Main")}
          className={expanded ? "is-open" : ""}
        >
          {sections.map(([id, label]) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={active === id ? "location" : undefined}
              onClick={() => setExpanded(false)}
            >
              {t(label)}
            </a>
          ))}
        </nav>
        <div className="landing-actions">
          <Link to="/login" className="login-btn">
            {t("Log in")} <Icon name="arrow" />
          </Link>
          <LanguagePicker />
        </div>
      </div>
    </header>
  );
}
