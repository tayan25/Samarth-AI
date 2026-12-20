import { useLayoutEffect } from "react";
import { languages, useLanguage } from "@/i18n/Language";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import FloatingAsk from "@/features/assistant/components/FloatingAsk";
import variables from "@/styles/variables.css?raw";
import reset from "@/styles/reset.css?raw";
import global from "@/styles/global.css?raw";

import common from "@/styles/common.css?raw";
import finish from "@/styles/finish.css?raw";
import motion from "@/styles/motion.css?raw";
import mobile from "@/styles/mobile.css?raw";
import { usePageMotion } from "@/components/common/Motion";
import { useFieldTracking } from "@/features/assistant/services/fieldContext";
import { usePreferences } from "@/access/Preferences";
const shared = variables + reset + common;
const fontUrl =
  "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,500&family=Hind:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap";

// The original pages reuse selectors such as .hero and .brand with different rules.
// Mount only the active page's stylesheet and keep its original cascade order.
export default function MainLayout({
  title,
  css,
  standalone,
  children,
  voice,
  onPassOrb,
}) {
  const { t, locale } = useLanguage();
  const route = useLocation();
  const path = route.pathname.toLowerCase().replace(/\/+$/, "") || "/";
  usePageMotion(path);
  const { pageAware } = usePreferences();
  useFieldTracking(path, pageAware);
  useLayoutEffect(() => {
    document.title = t(title);
  }, [title, t]);
  useLayoutEffect(() => {
    const target = document.getElementById(route.hash.slice(1));
    if (target) {
      if (route.state?.voiceNavigation) {
        if (target.id === "farm-ledger") {
          const details = target.querySelector("details");
          if (details) details.open = true;
        }
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
      target.scrollIntoView({ behavior: "instant" });
    }
    else window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [title, route]);

  return (
    <>
      {createPortal(
        <>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossOrigin="anonymous"
          />
          <link rel="stylesheet" href={fontUrl} />
          {locale !== "en" && (
            <link
              rel="stylesheet"
              href={
                "https://fonts.googleapis.com/css2?family=Noto+Sans+" +
                languages[locale].font.replaceAll(" ", "+") +
                ":wght@400;500;600;700&display=swap"
              }
            />
          )}
          <style>{shared}</style>
          {!standalone && <style>{global}</style>}
          {css && <style>{css}</style>}
          <style>{finish}</style>
          <style>{motion}</style>
          <style>{mobile}</style>
        </>,
        document.head,
      )}
      {children}
      {path !== "/login" && path !== "/business-chat" && (
        <FloatingAsk key={path} path={path} voice={voice} onPassOrb={onPassOrb} />
      )}
    </>
  );
}
