import { afterEach, expect, it, vi } from "vitest";
import {
  createVoiceMetrics,
  METRICS_KEY,
} from "@/features/assistant/services/voiceMetrics";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it("records one first-audio sample per turn and distinguishes failures and cancellations", () => {
  const store = new Map();
  vi.stubGlobal("sessionStorage", {
    getItem: (k) => store.get(k),
    setItem: (k, v) => store.set(k, v),
  });
  const clock = vi.spyOn(performance, "now");
  const metrics = createVoiceMetrics();
  metrics.begin("bn");
  clock.mockReturnValue(500);
  metrics.submit();
  clock.mockReturnValue(920);
  metrics.audio();
  clock.mockReturnValue(1100);
  metrics.audio();
  metrics.finish();
  metrics.finish(true);
  metrics.begin("hi");
  metrics.finish(true);
  metrics.begin("en");
  metrics.cancel();
  metrics.finish(true);
  expect(JSON.parse(store.get(METRICS_KEY))).toEqual({
    bn: { turns: 1, failed: 0, audioTurns: 1, totalFirstAudioMs: 420 },
    hi: { turns: 1, failed: 1, audioTurns: 0, totalFirstAudioMs: 0 },
  });
});
it("keeps working without browser storage", () => {
  vi.stubGlobal("sessionStorage", undefined);
  const metrics = createVoiceMetrics();
  metrics.begin("en");
  expect(() => metrics.finish(true)).not.toThrow();
});
