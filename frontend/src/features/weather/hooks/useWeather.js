import { useEffect, useState } from "react";
import { getCoordinates } from "@/hooks/useGeolocation";
import { getWeather, kolkata, checkHealth } from "../services/weatherService";
export function useWeather() {
  const [data, setData] = useState();
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    checkHealth(signal).catch((error) => {
      if (!signal.aborted) console.error(error);
    });
    let loading = false;
    async function load() {
      if (loading || signal.aborted || document.hidden) return;
      loading = true;
      const coords = await getCoordinates({
        timeout: 10000,
        maximumAge: 60000,
      }).catch(() => kolkata);
      if (signal.aborted) return;
      try {
        let fallback = coords === kolkata;
        const result = await getWeather(coords, signal).catch((error) => {
          if (signal.aborted || coords === kolkata) throw error;
          fallback = true;
          return getWeather(kolkata, signal);
        });
        if (!signal.aborted && !result.error && result.location) {
          const matched =
            !fallback &&
            result.latitude === coords.latitude &&
            result.longitude === coords.longitude;
          const location = fallback
            ? "Kolkata, West Bengal"
            : matched && /^unknown/i.test(result.location)
              ? "Device location"
              : result.location;
          setData({ ...result, location, fallback });
        } else if (!signal.aborted) setData(null);
      } catch (error) {
        if (!signal.aborted) setData(null);
      } finally {
        loading = false;
      }
    }
    const timer = setTimeout(load, 100);
    const interval = setInterval(load, 30 * 60 * 1000);
    window.addEventListener("online", load);
    document.addEventListener("visibilitychange", load);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("online", load);
      document.removeEventListener("visibilitychange", load);
      controller.abort();
    };
  }, []);
  return data;
}
