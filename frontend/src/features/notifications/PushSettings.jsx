import { useState, useEffect } from "react";
import { apiUrl, getJson } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/i18n/Language";

async function update(action, sub) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) throw Error();
  const r = await fetch(apiUrl + "/push/" + action, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + session.access_token,
    },
    body: JSON.stringify(
      action === "enable" ? sub.toJSON() : { endpoint: sub.endpoint },
    ),
  });
  if (!r.ok) throw Error();
  return (await r.json()).enabled;
}

export default function PushSettings() {
  const { t } = useLanguage();
  const [manager, setManager] = useState(null);
  const [key, setKey] = useState("");
  const [on, toggle] = useState(false);
  const [busy, wait] = useState(true);
  const [error, fail] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      if (
        !window.PushManager ||
        !window.Notification ||
        !navigator.serviceWorker
      )
        throw Error();
      const registration = await navigator.serviceWorker.ready;
      const push = registration.pushManager;
      const sub = await push.getSubscription();
      const enabled = sub && (await update("status", sub));
      const result = await getJson("/push/key");
      if (!active) return;
      setManager(push);
      setKey(result.key);
      toggle(!!enabled);
      if (!result.key)
        fail("Background reminders have not been configured yet.");
    }
    load()
      .catch(() => {
        if (active)
          fail("Background reminders are unavailable on this device.");
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, []);
  async function click() {
    wait(true);
    fail("");
    try {
      if (!on && (await Notification.requestPermission()) !== "granted")
        throw Error();
      const current = await manager.getSubscription();
      if (on) {
        if (current) {
          await update("disable", current);
          await current.unsubscribe();
        }
        toggle(false);
      } else {
        if (current) await current.unsubscribe();
        const raw = atob(key.replaceAll("-", "+").replaceAll("_", "/") + "=");
        const sub = await manager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: Uint8Array.from(raw, (c) => c.charCodeAt(0)),
        });
        try {
          toggle(await update("enable", sub));
        } catch (e) {
          await sub.unsubscribe();
          throw e;
        }
      }
    } catch {
      fail("Browser alerts unavailable. Check browser permissions.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="push-settings">
      <h3>{t("Background reminders")}</h3>
      <p>
        {t(
          "Get reminders for saved farm tasks and application checklists even when the app is closed.",
        )}
      </p>
      {manager && (key || on) && (
        <button type="button" disabled={busy} onClick={click}>
          {t(
            on
              ? "Turn off background reminders"
              : "Enable background reminders",
          )}
        </button>
      )}
      {error && <p role="status">{t(error)}</p>}
    </div>
  );
}
