import { it, expect, vi } from "vitest";
import {
  startPilot,
  discardPilot,
  pilotReport,
} from "@/features/pilot/session";
import { createVoiceMetrics } from "@/features/assistant/services/voiceMetrics";

it("counts only opted-in turns and excludes unrelated conversation content", () => {
  const metrics = createVoiceMetrics();
  vi.stubGlobal("sessionStorage", undefined);
  try {
    metrics.begin("bn");
    startPilot("voice");
    metrics.finish();
    metrics.begin("bn");
    metrics.finish(true);
    metrics.begin("en");
    metrics.cancel();
    metrics.begin("bn");
    metrics.finish();
    expect(pilotReport("bn", true, null)).toEqual({
      id: expect.any(String),
      task: "voice",
      locale: "bn",
      completed: true,
      helpful: null,
      version: 1,
      turns: 2,
      failed: 1,
    });
    discardPilot();
    expect(() => pilotReport("en", true, true)).toThrow();
  } finally {
    discardPilot();
    vi.unstubAllGlobals();
  }
});
