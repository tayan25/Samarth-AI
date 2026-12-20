import { apiUrl } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { personalContext, planVersion } from "@/features/profile/services/personal";
import {
  preferences,
  transcript,
} from "@/features/profile/services/farmService";

export function socketAddress() {
  return apiUrl.replace(/^http/, "ws") + "/ws/voice";
}

// One shared connection per assistant. Only retry before any turn is sent.
export function createChat(context, onMessage, onClose, selection, owner) {
  let socket, opening, cancel, log, pageKey, memory = false;
  function connect(page) {
    // Live system instructions are fixed at connection time. Reuse only
    // while the page snapshot is unchanged, including during hands-free turns.
    const key = JSON.stringify([page, selection?.fresh ? "" : planVersion(owner)]);
    if (key !== pageKey) cancel?.();
    pageKey = key;
    if (opening) return opening;
    if (socket?.readyState === WebSocket.OPEN) return Promise.resolve(socket);

    opening = new Promise((resolve, reject) => {
      let timer,
        retry,
        stopped = false,
        ready = false;
      function finish(notify) {
        if (stopped) return;
        stopped = true;
        clearTimeout(timer);
        clearTimeout(retry);
        const current = socket;
        socket = opening = cancel = null;
        current?.close();
        reject(new Error("Voice connection closed"));
        if (notify) onClose();
      }
      cancel = () => finish(false);
      function attempt(retried) {
        if (stopped) return;
        const current = new WebSocket(socketAddress());
        socket = current;
        current.binaryType = "arraybuffer";
        timer = setTimeout(() => finish(true), 22000);
        current.onopen = async () => {
          try {
            const { data, error } = await supabase.auth.getSession();
            if (socket !== current || stopped) return;
            if (error || !data.session?.access_token) return finish(true);
            const id = data.session.user?.id;
            if (selection && selection.owner !== id) return finish(true);
            if (owner && id !== owner) return finish(true);
            const [prefs, personal] = await Promise.all([
              id && !selection?.fresh
                ? await preferences(id, AbortSignal.timeout(2500)).catch(() => {
                    if (!stopped) onMessage({ type: "preferences_error" });
                    return null;
                  })
                : null,
              id && !selection?.fresh ? personalContext(id).catch(() => undefined) : undefined,
            ]);
            if (socket !== current || stopped) return;
            log = transcript(id, prefs?.save_history === true);
            memory = prefs?.memory_enabled === true;
            const farm = prefs
              ? {
                  crops: prefs.crops,
                  area: prefs.area,
                  irrigation: prefs.irrigation,
                }
              : undefined;
            current.send(
              JSON.stringify({
                type: "auth",
                access_token: data.session.access_token,
                context: context ?? null,
                page,
                farm,
                personal,
                facts: prefs?.memory_enabled ? prefs.facts : undefined,
                recall_enabled: memory || undefined,
                exchange_id: selection?.id,
              }),
            );
          } catch {
            if (socket === current) finish(true);
          }
        };
        current.onmessage = ({ data }) => {
          if (stopped || socket !== current) return;
          let message;
          try {
            message =
              typeof data === "string"
                ? JSON.parse(data)
                : { type: "audio", data };
          } catch {
            return finish(true);
          }
          if (!ready) {
            if (message?.type !== "connected") return finish(true);
            ready = true;
            clearTimeout(timer);
            opening = null;
            resolve(current);
            return;
          }
          log?.receive(message).catch(() => {
            if (!stopped) onMessage({ type: "history_error" });
          });
          onMessage(message);
        };
        current.onclose = ({ code } = {}) => {
          if (stopped || socket !== current) return;
          clearTimeout(timer);
          if (!ready && !retried && [1006, 1011].includes(code)) {
            socket = null;
            retry = setTimeout(() => attempt(true), 600);
          } else finish(true);
        };
      }
      attempt(false);
    });
    return opening;
  }
  return {
    connect,
    allowsMemory: () => memory,
    begin: (text) => log?.begin(text),
    close: () => cancel?.(),
  };
}
