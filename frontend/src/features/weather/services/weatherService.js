import { getJson } from "@/lib/api";
export const kolkata = { latitude: 22.5726, longitude: 88.3639 };
export const getWeather = ({ latitude, longitude }, signal) =>
  getJson("/weather?" + new URLSearchParams({ latitude, longitude }), signal);
export const checkHealth = (signal) => getJson("/health", signal);
