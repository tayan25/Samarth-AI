export const apiUrl = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");
export async function getJson(path, signal) {
  const response = await fetch(apiUrl + path, { signal });
  if (!response.ok) throw new Error("Backend returned HTTP " + response.status);
  return response.json();
}
