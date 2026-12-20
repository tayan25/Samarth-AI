import { useLayoutEffect, useRef } from "react";
import { usePreferences } from "@/access/Preferences";
import { useLanguage } from "@/i18n/Language";

const reduce = "(prefers-reduced-motion: reduce)";

// Only animate visible content. Nothing starts hidden, even without JS support.
export function usePageMotion(path) {
  const { lite } = usePreferences();
  useLayoutEffect(() => {
    if (lite || !window.IntersectionObserver || !Element.prototype.animate)
      return;
    const preference = matchMedia(reduce);
    if (preference.matches) return;
    const running = new Set();
    function play(node, frames, duration, delay = 0) {
      const effect = node.animate(frames, {
        duration,
        delay,
        fill: "backwards",
        easing: "cubic-bezier(.2,.7,.25,1)",
      });
      running.add(effect);
      effect.onfinish = effect.oncancel = () => running.delete(effect);
    }
    const page = document.querySelector(
      "#root main, #root .hero, #root .page-header + section",
    );
    if (page && !location.hash)
      play(page, [{ opacity: 0.55 }, { opacity: 1 }], 240);

    const observer = new IntersectionObserver((entries) => {
      let order = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (target.matches(":focus-within, :target") || document.hidden)
          continue;
        play(
          target,
          [
            { opacity: 0.35, translate: "0 10px" },
            { opacity: 1, translate: "0 0" },
          ],
          340,
          Math.min(order++, 3) * 42,
        );
      }
    });
    document
      .querySelectorAll(
        ".landing-cards article, .story-card, .feature-card, .service-item, .hub-grid a, .section-title, .landing-services h2, .garden-scene, .farm-tool h2, .faq-item, .team article",
      )
      .forEach((node) => observer.observe(node));
    function stop() {
      observer.disconnect();
      running.forEach((effect) => effect.cancel());
      preference.removeEventListener("change", stop);
    }
    preference.addEventListener("change", stop);
    return stop;
  }, [path, lite]);
}

export function Count({ value }) {
  const { locale } = useLanguage();
  const { lite } = usePreferences();
  const visual = useRef(null);
  const numeric = Number.isSafeInteger(value) && value >= 0;
  const label = numeric ? value.toLocaleString(locale) : value;
  useLayoutEffect(() => {
    const node = visual.current;
    const preference = matchMedia(reduce);
    if (
      !node ||
      !numeric ||
      !value ||
      lite ||
      preference.matches ||
      document.hidden
    )
      return;
    const format = new Intl.NumberFormat(locale);
    node.textContent = format.format(0);
    const start = performance.now();
    let frame;
    function tick(now) {
      const fraction = Math.max(0, Math.min(1, (now - start) / 450));
      node.textContent = format.format(
        Math.floor(value * (1 - (1 - fraction) ** 3)),
      );
      if (fraction < 1) frame = requestAnimationFrame(tick);
    }
    function finish() {
      cancelAnimationFrame(frame);
      node.textContent = label;
      preference.removeEventListener("change", finish);
    }
    preference.addEventListener("change", finish);
    frame = requestAnimationFrame(tick);
    return finish;
  }, [label, value, numeric, locale, lite]);
  if (!numeric) return value;
  return (
    <span className="motion-count">
      <span className="count-final">{label}</span>
      <span key={locale + value} ref={visual} aria-hidden="true">
        {label}
      </span>
    </span>
  );
}

export function LoadingLine({ children }) {
  return (
    <span className="loading-line">
      <span>{children}</span>
    </span>
  );
}
