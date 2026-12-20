const key = "samarthBusinessContext";
export function storeContext(context) {
  sessionStorage.setItem(key, JSON.stringify(context));
}
export function readContext() {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}
