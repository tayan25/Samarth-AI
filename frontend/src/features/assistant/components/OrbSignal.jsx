import { useEffect, useRef } from "react";
import "./OrbSignal.css";
import { usePreferences } from "@/access/Preferences";

const heights = [3, 7, 12, 8, 16, 10, 6, 13, 18, 9, 14, 6, 3];

export default function OrbSignal({ voice }) {
  const signal = useRef(null);
  const { lite } = usePreferences();
  const { phase = "ready", level, live } = voice ?? {};
  useEffect(() => {
    if (lite || !level || !["listening", "speaking"].includes(phase)) return;
    const node = signal.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame,
      visible = false,
      last = 0,
      strength = 0;
    const trail = new Array(7).fill(0);
    const bars = node.querySelectorAll("b");
    function draw(now) {
      frame = requestAnimationFrame(draw);
      if (now - last < 33) return;
      last = now;
      strength = Math.max(level(phase), strength * 0.8);
      node.style.setProperty("--energy", strength.toFixed(3));
      if (phase === "speaking") {
        trail.unshift(strength);
        trail.pop();
        bars.forEach((bar, i) => {
          bar.style.transform =
            "scaleY(" + (0.14 + trail[Math.abs(i - 6)]) + ")";
        });
      }
    }
    function update() {
      cancelAnimationFrame(frame);
      if (visible && !motion.matches && !document.hidden)
        frame = requestAnimationFrame(draw);
      else {
        node.style.removeProperty("--energy");
        bars.forEach((bar) => bar.style.removeProperty("transform"));
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(node);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      cancelAnimationFrame(frame);
      node.style.removeProperty("--energy");
      bars.forEach((bar) => bar.style.removeProperty("transform"));
    };
  }, [phase, level, lite]);

  return (
    <i
      ref={signal}
      className="orb-signal"
      aria-hidden="true"
      data-state={phase}
      data-live={!!live}
    >
      {phase === "speaking" && (
        <em>
          {heights.map((height, index) => (
            <b key={index} style={{ height: height + "px" }} />
          ))}
        </em>
      )}
    </i>
  );
}
