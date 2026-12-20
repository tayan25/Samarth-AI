import { useRef, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/i18n/Language";
import { Glyph, tools } from "@/features/home/components/FarmOverview";

const narrow = window.matchMedia("(max-width: 760px)");
function subscribe(notify) {
  narrow.addEventListener("change", notify);
  return () => narrow.removeEventListener("change", notify);
}
export function useMobile() {
  return useSyncExternalStore(subscribe, () => narrow.matches);
}

export function tap() {
  if (
    navigator.vibrate &&
    !document.documentElement.matches(".samarth-lite") &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    navigator.vibrate(8);
}

export default function MobileTools({ path }) {
  const { t } = useLanguage();
  const sheet = useRef(null);
  function close() {
    sheet.current.close();
  }
  return (
    <>
      <Link
        to="/dashboard"
        aria-current={path === "/dashboard" ? "page" : undefined}
        onClick={() => {
          if (path === "/dashboard") window.scrollTo(0, 0);
        }}
      >
        <Glyph name="garden" />
        {t("Home")}
      </Link>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          sheet.current.showModal();
          tap();
        }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          {[3, 14].flatMap((x) =>
            [3, 14].map((y) => (
              <rect key={x + "-" + y} x={x} y={y} width="7" height="7" rx="2" />
            )),
          )}
        </svg>
        {t("More tools")}
      </button>
      <dialog
        className="mobile-tools"
        ref={sheet}
        aria-label={t("Quick navigation")}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <section>
          <header>
            <h2>{t("Quick navigation")}</h2>
            <button type="button" onClick={close} aria-label={t("Close menu")}>
              ×
            </button>
          </header>
          <div className="hub-grid">
            {tools(t).map(([url, icon, label]) => {
              const content = (
                <>
                  <Glyph name={icon} />
                  <span>{label}</span>
                </>
              );
              if (url.startsWith("#") && path === "/dashboard")
                return (
                  <a href={url} key={url} onClick={close}>
                    {content}
                  </a>
                );
              return (
                <Link
                  to={url.startsWith("#") ? "/dashboard" + url : url}
                  key={url}
                  onClick={close}
                >
                  {content}
                </Link>
              );
            })}
          </div>
        </section>
      </dialog>
    </>
  );
}
