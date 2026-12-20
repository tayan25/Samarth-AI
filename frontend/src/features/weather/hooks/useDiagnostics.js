import { useState } from "react";
import { getCoordinates } from "@/hooks/useGeolocation";
import { getWeather, kolkata, checkHealth } from "../services/weatherService";
const slots = {
  testHealth: "healthResult",
  testWeather: "weatherResult",
  testGeolocation: "geoResult",
  fullWeatherTest: "fullResult",
};
export function useDiagnostics() {
  const [results, setResults] = useState({});
  async function run(test) {
    const slot = slots[test];
    const entries = [];
    function add(text, type = "", data) {
      entries.push({ text, type, data });
      const rows = entries.slice();
      setResults((old) => ({ ...old, [slot]: rows }));
    }
    try {
      if (test === "testHealth") {
        add("Testing...");
        const data = await checkHealth();
        entries.length = 0;
        return add("✓ Backend is running!", "success", data);
      }
      if (test === "testGeolocation") {
        add("Requesting location...");
        const coords = await getCoordinates();
        entries.length = 0;
        return add(
          "✓ Location obtained!",
          "success",
          "Latitude: " + coords.latitude + "\nLongitude: " + coords.longitude,
        );
      }
      let coords = kolkata;
      if (test === "fullWeatherTest") {
        add("Running full test...");
        add("1. Checking backend...");
        await checkHealth();
        add("✓ Backend OK", "success");
        add("2. Getting location...");
        coords = await getCoordinates({ timeout: 5000 });
        add(
          "✓ Location: " + coords.latitude + ", " + coords.longitude,
          "success",
        );
        add("3. Fetching weather...");
      } else add("Fetching...");
      const data = await getWeather(coords);
      if (test === "testWeather") entries.length = 0;
      if (data.error)
        return add(
          test === "testWeather"
            ? "✗ API Error: " + data.message
            : "✗ Weather API error: " + data.message,
          "error",
          test === "testWeather" ? data : null,
        );
      add("✓ Weather data received!", "success", data);
    } catch (error) {
      if (test !== "fullWeatherTest") entries.length = 0;
      add(
        (test === "testGeolocation" ? "✗ Geolocation error: " : "✗ Error: ") +
          error.message,
        "error",
      );
    }
  }
  return { run, results };
}
