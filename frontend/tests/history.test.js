import { expect, it, vi } from "vitest";
import { transcript } from "@/features/profile/services/farmService";

vi.mock("@/lib/supabase", () => ({ supabase: {} }));

it("discards disabled, interrupted, and incomplete exchanges", async () => {
  const save = vi.fn();
  for (const enabled of [false, true]) {
    const log = transcript("user", enabled, save);
    log.begin("First");
    await log.receive({ type: "assistant_transcript", text: "Partial" });
    if (enabled) log.begin("Replacement");
    await log.receive({ type: "turn_complete" });
  }
  expect(save).not.toHaveBeenCalled();
});

it("saves one original typed question with joined text and no audio", async () => {
  vi.stubGlobal("window", new EventTarget());
  try {
    const save = vi.fn().mockResolvedValue({ error: null });
    const log = transcript("owner", true, save);
    log.begin("Rice?");
    await log.receive({ type: "transcript", text: "Reply in Hindi. Rice?" });
    await log.receive({ type: "audio", data: new ArrayBuffer(8) });
    await log.receive({ type: "assistant_transcript", text: "Test " });
    await log.receive({ type: "assistant_transcript", text: "answer" });
    await log.receive({ type: "turn_complete" });
    await log.receive({ type: "turn_complete" });
    expect(save).toHaveBeenCalledExactlyOnceWith({
      user_id: "owner",
      question: "Rice?",
      answer: "Test answer",
    });
  } finally {
    vi.unstubAllGlobals();
  }
});
