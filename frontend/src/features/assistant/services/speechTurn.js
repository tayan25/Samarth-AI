import { encodePcm } from "./voiceService";

// Mono 16 kHz. Measure small frames so a word near a buffer boundary counts.
const RATE = 16000;
const FRAME = 512;
const PRE_ROLL = 0.45 * RATE;
const INITIAL_WAIT = 10 * RATE;
const LIMIT = 90 * RATE;

export function createSpeechTurn(
  send,
  initialWait = INITIAL_WAIT / RATE,
  longerPauses = () => false,
) {
  let noise = 0.002,
    peak = 0,
    loudFrames = 0,
    quietSamples = 0,
    total = 0;
  let started = false,
    finished = false;
  const lead = [];

  function begin() {
    started = true;
    send(JSON.stringify({ activity_start: true }));
    for (const chunk of lead) send(chunk);
    lead.length = 0;
  }

  function push(input) {
    if (finished) return;
    for (let offset = 0; offset < input.length; offset += FRAME) {
      const frame = input.subarray(offset, offset + FRAME);
      let sum = 0;
      for (const sample of frame) sum += sample * sample;
      const level = Math.sqrt(sum / frame.length);
      total += frame.length;
      // Track quiet background levels but don't raise the floor during speech.
      // A low, steady fan can remain audible after the speaker stops.
      // Bound the relative threshold so a single loud sound cannot mask a quiet voice.
      const threshold = started
        ? Math.max(0.004, noise * 2, Math.min(0.025, peak * 0.14))
        : Math.max(0.007, noise * 3);
      if (!started && level < threshold) noise += 0.08 * (level - noise);
      if (level >= threshold) peak = Math.max(peak * 0.975, level);
      if (started) {
        send(encodePcm(frame));
        quietSamples = level >= threshold ? 0 : quietSamples + frame.length;
        if (
          quietSamples >= (longerPauses() ? 2.5 : 1.2) * RATE ||
          total >= LIMIT
        )
          return "complete";
      } else {
        lead.push(encodePcm(frame));
        if (lead.length > Math.ceil(PRE_ROLL / FRAME)) lead.shift();
        loudFrames =
          level >= threshold ? loudFrames + 1 : Math.max(0, loudFrames - 1);
        if (loudFrames >= 3) begin();
        else if (total >= initialWait * RATE) return "silent";
      }
    }
  }

  // A manual stop can submit a very short utterance below the detection threshold.
  function finish(manual = false) {
    if (finished) return false;
    finished = true;
    if (manual && !started && lead.length) begin();
    lead.length = 0;
    if (started) send(JSON.stringify({ audio_end: true }));
    return started;
  }
  return { push, finish };
}
