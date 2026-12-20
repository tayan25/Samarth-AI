import { formCommand } from "@/features/business/services/formCommand";
import { languages, useLanguage } from "@/i18n/Language";
import { useState, useRef, useEffect, useCallback } from "react";
import { createAudio } from "../services/voiceService";
import { useNavigate } from "react-router-dom";
import { destination } from "../services/voiceNavigation";
import { requestedAction } from "../services/planActions";
import { suggestNote } from "@/features/profile/services/notes";
import { createVoiceMetrics } from "../services/voiceMetrics";
import { createChat } from "../services/chatService";
import { watchFarm } from "@/features/profile/services/farmService";
import { onPersonalChange } from "@/features/profile/services/personal";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { createSpeechTurn } from "../services/speechTurn";
import { analyzeFile } from "../services/attachment";
import { currentPage } from "../services/pageContext";

const labels = {
  offline: [
    "Offline",
    "Check your connection. Your question will not be sent automatically.",
    "",
  ],
  disconnected: ["No response", "Connection lost. Tap to try again.", ""],
  retry: ["No response", "Tap the microphone to try again.", ""],
  unavailable: [
    "Unavailable",
    "Check your microphone permission and connection, then try again.",
    "",
  ],
  ready: ["Ready", "Samarth is ready", ""],
  listening: [
    "Listening",
    "Speak now. I'll respond when you pause.",
    "listening",
  ],
  silent: [
    "No speech detected",
    "I didn't hear you. Tap the microphone to try again.",
    "",
  ],
  processing: ["Processing…", "Processing your question...", ""],
  speaking: ["Samarth is speaking", "Samarth is speaking...", "speaking"],
  knowledge: [
    "Checking knowledge",
    "Searching Samarth's knowledge base...",
    "",
  ],
};
export function useVoice(context, selection, reviewPlan) {
  const owner = useAuth()?.id;
  const { t, locale } = useLanguage();
  const translate = useRef(t);
  const navigate = useNavigate();
  const router = useRef(navigate);
  useEffect(() => {
    router.current = navigate;
    translate.current = t;
  }, [t, navigate]);
  const [phase, setPhase] = useState(navigator.onLine ? "ready" : "offline");
  const [longer, setLonger] = useState(false);
  const [draft, setDraft] = useState("");
  const [used, setUsed] = useState(false);
  const preferences = useRef({ locale, longer });
  useEffect(() => {
    preferences.current = { locale, longer };
  }, [locale, longer]);
  const [messages, setMessages] = useState([]);
  const [candidate, setCandidate] = useState(null);
  const [listening, setListening] = useState(false);
  const [live, setLive] = useState(false);
  const session = useRef(null);
  const level = useCallback((state) => session.current?.level(state) ?? 0, []);
  useEffect(() => {
    const metrics = createVoiceMetrics();
    let spoken = "";
    let typed = "";
    function travel(text) {
      const path = location.pathname.replace(/\/+$/, "") || "/";
      if (!disposed && formCommand(text,path,translate.current)) {
        endLive();
        return true;
      }
      if (!disposed && owner && reviewPlan && path === "/dashboard") {
        const action = requestedAction(text, translate.current);
        if (action) {
          endLive();
          reviewPlan(action);
          return true;
        }
      }
      const target = destination(text, path, !!owner, translate.current);
      if (!target || disposed) return false;
      // Leaving a page can discard form edits. In-page jumps preserve them.
      const leaving = target.to.split("#")[0] !== path;
      endLive();
      if (leaving && !window.confirm(translate.current("Open {page}?").replace("{page}", target.label))) return true;
      router.current(target.to, { state: { voiceNavigation: true } });
      return true;
    }
    let disposed = false,
      request = 0,
      turn = 0,
      recording = false,
      handsFree = false,
      playing = false,
      complete = false,
      receivedReply = false,
      restart,
      liveMic,
      responseTimer,
      speech,
      deadline;
    const audio = createAudio(() => {
      playing = false;
      resumeLive();
      if (!disposed && !recording && !responseTimer)
        setPhase((current) => (current === "speaking" ? "ready" : current));
    });
    function resumeLive() {
      if (!handsFree || !complete || playing || recording || disposed) return;
      complete = false;
      // Let speaker echo decay before enabling the microphone.
      restart = setTimeout(() => start(), 350);
    }
    function endLive(phase = "ready") {
      typed = "";
      spoken = "";
      if (["offline", "disconnected", "retry", "unavailable"].includes(phase))
        metrics.finish(true);
      else metrics.cancel();
      handsFree = recording = playing = complete = false;
      request++;
      clearTimeout(restart);
      clearTimeout(deadline);
      clearWait();
      speech = liveMic = null;
      chat.close();
      audio.close();
      if (!disposed) {
        setLive(false);
        setListening(false);
        setPhase(navigator.onLine ? phase : "offline");
      }
    }
    function toggleLive() {
      if (handsFree) return endLive();
      if (recording || responseTimer || playing) return;
      handsFree = true;
      setLive(true);
      start();
    }
    function onHidden() {
      if (document.hidden && (handsFree || recording)) endLive();
    }
    function offline() {
      endLive("offline");
    }
    function online() {
      setPhase((p) => (p === "offline" ? "ready" : p));
    }
    function exit() {
      endLive();
    }
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    window.addEventListener("pagehide", exit);
    document.addEventListener("visibilitychange", onHidden);
    function append(role, text, system = false, source) {
      const key = turn + "-" + role;
      setMessages((old) => {
        const existing = old.find((m) => m.key === key);
        const evidence = source
          ? [...(existing?.evidence ?? []), source]
          : existing?.evidence;
        if (!existing) return [...old, { key, role, text, system, evidence }];
        return old.map((m) =>
          m.key === key ? { ...m, text: m.text + text, evidence } : m,
        );
      });
    }
    function clearWait() {
      clearTimeout(responseTimer);
      responseTimer = undefined;
    }
    function retry() {
      metrics.finish(true);
      if (handsFree) return endLive("retry");
      clearWait();
      chat.close();
      setPhase("retry");
      append("samarth", "Sorry, I couldn't process that request.", true);
    }
    function armTimeout() {
      clearWait();
      responseTimer = setTimeout(retry, 30000);
    }
    function waitForReply() {
      metrics.submit();
      receivedReply = false;
      armTimeout();
      setPhase("processing");
    }
    function receiveReply() {
      receivedReply = true;
      armTimeout();
    }
    function receive(message) {
      switch (message.type) {
        case "evidence":
          append("samarth", "", false, message);
          break;
        case "preferences_error":
          append(
            "notice",
            "Farm details could not load. This conversation will not be saved.",
            true,
          );
          break;
        case "history_error":
          append(
            "notice",
            translate.current("Could not save this conversation."),
            true,
          );
          break;
        case "audio":
          if (!message.data.byteLength) break;
          metrics.audio();
          playing = true;
          receiveReply();
          audio.play(message.data);
          if (!recording) setPhase("speaking");
          break;
        case "transcript":
          spoken += message.text;
          append("user", message.text);
          if (!recording) setPhase("processing");
          break;
        case "assistant_transcript":
          receiveReply();
          append("samarth", message.text);
          setPhase("speaking");
          break;
        case "tool_call":
          if (responseTimer) armTimeout();
          setPhase("knowledge");
          break;
        case "turn_complete":
          if (!recording) {
            const command = spoken;
            spoken = "";
            if (travel(command)) return;
            if (!receivedReply) return retry();
            if (owner && chat.allowsMemory()) {
              setCandidate(suggestNote(typed || command, owner));
            }
            typed = "";
            clearWait();
            metrics.finish();
            complete = true;
            resumeLive();
            if (!playing) setPhase("ready");
          }
          break;
        case "error":
          if (handsFree) return retry();
          if (recording) stop("unavailable");
          retry();
          break;
      }
    }
    function stop(reason = "manual") {
      if (!recording) return;
      recording = false;
      clearTimeout(deadline);
      if (handsFree) {
        if (reason === "unavailable" || !speech?.finish())
          return endLive(reason === "unavailable" ? "unavailable" : "silent");
        liveMic.getAudioTracks()[0].enabled = false;
        speech = null;
        setListening(false);
        return waitForReply();
      }
      audio.stop();
      const submitted = speech?.finish(reason === "manual");
      speech = null;
      if (!disposed) {
        setListening(false);
        if (submitted && reason !== "unavailable") return waitForReply();
        if (reason === "unavailable") metrics.finish(true);
        else metrics.cancel();
        setPhase(reason === "unavailable" ? "unavailable" : "silent");
      }
    }
    const chat = createChat(
      context,
      receive,
      () => {
        if (handsFree || recording || responseTimer) {
          const pending = !!responseTimer;
          endLive("disconnected");
          if (pending)
            append("notice", "Sorry, I couldn't process that request.", true);
        }
      },
      selection,
      owner,
    );
    const stopPersonal = onPersonalChange(owner, () => endLive());
    const unsubscribe = watchFarm((type) => {
      if (type === "farm-history") return;
      setCandidate(null);
      if (type === "memory-added") return;
      endLive();
      setMessages([]);
      setDraft("");
    });
    function interrupt() {
      const resume = handsFree;
      if (complete && !recording) {
        clearTimeout(restart);
        audio.silence();
        playing = complete = false;
      } else endLive();
      handsFree = resume;
      setLive(resume);
      return start();
    }
    function toggle() {
      clearTimeout(restart);
      if (playing || responseTimer) return interrupt();
      if (handsFree) return endLive();
      if (recording) return stop();
      return start();
    }
    async function start() {
      typed = "";
      spoken = "";
      setUsed(true);
      if (!navigator.onLine) return offline();
      metrics.begin(preferences.current.locale);
      complete = false;
      if (responseTimer) {
        clearWait();
        chat.close();
      }
      const id = ++request;
      const page = currentPage();
      chat.begin();
      turn++;
      recording = true;
      setListening(true);
      setPhase("listening");
      try {
        audio.resume();
        const mic =
          liveMic ||
          (await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          }));
        if (disposed || !recording || request !== id) {
          mic.getTracks().forEach((t) => t.stop());
          return;
        }
        // Capture immediately, including words spoken while the socket opens.
        let socket;
        const pending = [];
        speech = createSpeechTurn(
          (chunk) => {
            if (!socket) pending.push(chunk);
            else if (socket.readyState === WebSocket.OPEN) socket.send(chunk);
          },
          handsFree ? 30 : undefined,
          () => preferences.current.longer,
        );
        const finish = (reason) => {
          if (!disposed && request === id) stop(reason);
        };
        if (liveMic) {
          liveMic.getAudioTracks()[0].enabled = true;
        } else {
          if (handsFree) liveMic = mic;
          mic.getAudioTracks()[0]?.addEventListener(
            "ended",
            () => {
              if (liveMic === mic) endLive("unavailable");
              else finish("unavailable");
            },
            { once: true },
          );
          audio.record(mic, (samples) => {
            if (!recording || (liveMic !== mic && request !== id)) return;
            const result = speech?.push(samples);
            if (result) stop(result);
          });
        }
        // Wall-clock fallback if a suspended tab stops delivering audio frames.
        deadline = setTimeout(() => finish("complete"), 91000);
        socket = await chat.connect(page);
        if (disposed || request !== id) return;
        for (const chunk of pending) socket.send(chunk);
        pending.length = 0;
      } catch (error) {
        if (disposed || request !== id) return;
        endLive("unavailable");
        console.error(error);
        if (context !== undefined && error.name === "NotAllowedError")
          alert(
            translate.current("Microphone access is required for voice input."),
          );
      }
    }
    async function send(text, language) {
      spoken = "";
      if (travel(text)) return true;
      if (!navigator.onLine) {
        offline();
        return false;
      }
      if (handsFree || recording || responseTimer) endLive();
      if (playing) {
        audio.silence();
        playing = false;
      }
      const id = ++request;
      complete = false;
      setPhase("processing");
      try {
        audio.resume();
        const ws = await chat.connect(currentPage());
        if (disposed || request !== id) return false;
        turn++;
        // Only the assistant receives the language preference. Keep the
        // user's own text unchanged in the transcript.
        const prompt =
          language === "en"
            ? text
            : `Please reply in ${languages[language].name}.\n${text}`;
        chat.begin(text);
        typed = text;
        ws.send(JSON.stringify({ text: prompt }));
        waitForReply();
        append("user", text);
        return true;
      } catch (error) {
        console.error(error);
        if (!disposed && request === id) {
          turn++;
          retry();
        }
        return false;
      }
    }
    async function analyze(payload, signal) {
      const id = ++request;
      setPhase("processing");
      try {
        const answer = await analyzeFile(payload, signal);
        if (disposed || signal.aborted || request !== id) return false;
        turn++;
        append("user", payload.question || translate.current("Analyze file"));
        append("samarth", answer);
        return true;
      } finally {
        if (!disposed && request === id) setPhase("ready");
      }
    }
    session.current = { toggle, toggleLive, send, analyze, endLive, interrupt, level: audio.level };
    return () => {
      disposed = true;
      unsubscribe();
      stopPersonal();
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
      window.removeEventListener("pagehide", exit);
      document.removeEventListener("visibilitychange", onHidden);
      endLive();
      session.current = null;
    };
  }, [context, selection, owner, reviewPlan]);
  const [status, footer, tone] = labels[phase];
  return {
    candidate: candidate?.user_id === owner ? candidate : null,
    discardNote: () => setCandidate(null),
    reviewPlan: reviewPlan && (() => {
      session.current.endLive();
      reviewPlan("choose");
    }),
    active: used || phase !== "ready" || messages.length > 0,
    replying: ["speaking", "processing", "knowledge"].includes(phase),
    listening,
    live,
    canStartLive: [
      "ready",
      "silent",
      "unavailable",
      "retry",
      "disconnected",
    ].includes(phase),
    phase,
    level,
    longer,
    setLonger,
    draft,
    setDraft,
    offline: phase === "offline",
    interrupt: () => session.current.interrupt(),
    cancel: () => session.current.endLive(),
    lastQuestion:
      [...messages].reverse().find((m) => m.role === "user")?.text ?? "",
    toggleLive: () => session.current.toggleLive(),
    toggle: () => session.current.toggle(),
    send: (text) => session.current.send(text, locale),
    analyze: owner ? (payload, signal) => session.current.analyze({ ...payload, locale, page: currentPage() }, signal) : null,
    messages,
    status,
    footer,
    tone,
  };
}
