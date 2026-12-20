import { useEffect, useRef, useState } from "react";
import { apiUrl } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/i18n/Language";
import { createAudio, encodePcm } from "../assistant/services/voiceService";

export default function VoiceExpense({ apply, busy, setBusy, blocked }) {
  const { t } = useLanguage();
  const current = useRef(null);
  const [recording, record] = useState(false);
  const [error, fail] = useState(false);
  function discard() {
    const task = current.current;
    current.current = null;
    if (task) {
      clearTimeout(task.timer);
      task.audio.close();
      task.controller.abort();
    }
  }
  useEffect(() => discard, []);
  function cancel() {
    discard();
    record(false);
    setBusy(false);
  }
  useEffect(() => {
    if (blocked && current.current) {
      discard();
      record(false);
      setBusy(false);
    }
  }, [blocked, setBusy]);
  async function finish() {
    const task = current.current;
    if (!task || task.finished) return;
    task.finished = true;
    clearTimeout(task.timer);
    task.audio.stop();
    record(false);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) throw Error();
      const response = await fetch(apiUrl + "/ledger/draft", {
        method: "POST",
        signal: AbortSignal.any([
          task.controller.signal,
          AbortSignal.timeout(35000),
        ]),
        headers: {
          "Content-Type": "application/octet-stream",
          Authorization: "Bearer " + session.access_token,
        },
        body: new Blob(task.parts),
      });
      if (!response.ok) throw Error();
      const draft = await response.json();
      if (current.current === task) apply(draft);
    } catch {
      if (current.current === task) fail(true);
    } finally {
      if (current.current === task) cancel();
    }
  }
  async function start() {
    const task = {
      audio: createAudio(),
      parts: [],
      controller: new AbortController(),
    };
    current.current = task;
    setBusy(true);
    fail(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (current.current !== task) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      task.audio.record(stream, (samples) => {
        if (task.parts.length < 312) task.parts.push(encodePcm(samples));
      });
      record(true);
      task.timer = setTimeout(finish, 20000);
    } catch {
      if (current.current === task) {
        fail(true);
        cancel();
      }
    }
  }
  return (
    <div>
      <p>
        {t(
          "Record up to 20 seconds. Audio goes to Gemini to draft an expense. Leave out private details.",
        )}
      </p>
      <button
        type="button"
        disabled={blocked || (busy && !recording)}
        onClick={recording ? finish : start}
      >
        {t(
          recording
            ? "Stop recording"
            : busy
              ? "Preparing draft…"
              : "Record expense",
        )}
      </button>
      {busy && (
        <button type="button" onClick={cancel}>
          {t("Cancel")}
        </button>
      )}
      {error && (
        <p role="alert">
          {t("Voice entry unavailable. Enter the details manually.")}
        </p>
      )}
    </div>
  );
}
