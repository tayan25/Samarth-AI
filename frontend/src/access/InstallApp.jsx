import { useState, useEffect } from "react";

let promptEvent;
let installed =
  globalThis.matchMedia?.("(display-mode: standalone)").matches || globalThis.navigator?.standalone;
globalThis.addEventListener?.("beforeinstallprompt", (event) => {
  event.preventDefault();
  promptEvent = event;
});
globalThis.addEventListener?.("appinstalled", () => {
  installed = true;
  promptEvent = null;
  window.dispatchEvent(new Event("samarth-installed"));
});

export default function InstallApp({ t }) {
  const [hidden, hide] = useState(!!installed);
  const [hint, show] = useState(false);
  useEffect(() => {
    const onInstalled = () => hide(true);
    window.addEventListener("samarth-installed", onInstalled);
    return () => window.removeEventListener("samarth-installed", onInstalled);
  }, []);
  async function install() {
    const event = promptEvent;
    if (!event) {
      show(true);
      return;
    }
    promptEvent = null;
    try {
      await event.prompt();
      await event.userChoice;
    } catch {
      show(true);
    }
  }
  return (
    <>
      {!hidden && (
        <button className="install-app" type="button" onClick={install}>
          {t("Install Samarth AI")}
        </button>
      )}
      {hint && !hidden && (
        <p role="status">
          {t(
            "Open the browser menu and choose Install app or Add to Home screen.",
          )}
        </p>
      )}
      <a className="guide-shortcut" href="/home-farming">
        {t("Offline guides")} ↗
      </a>
    </>
  );
}
