import { describe, it, expect } from "vitest";
import { createSpeechTurn } from "@/features/assistant/services/speechTurn";

function sampleTurn(longer) {
  const sent = [];
  const turn = createSpeechTurn((chunk) => sent.push(chunk), undefined, longer);
  function frames(count, amplitude = 0) {
    for (let i = 0; i < count; i++) {
      const samples = Float32Array.from(
        { length: 512 },
        (_, j) => amplitude * Math.sin(j / 10),
      );
      const result = turn.push(samples);
      if (result) return result;
    }
  }
  return { sent, frames, finish: turn.finish };
}
describe("automatic microphone turns", () => {
  it("keeps a two-second pause inside a single question over a low fan", () => {
    let slow = false;
    const { frames, finish, sent } = sampleTurn(() => slow);
    frames(16, 0.003);
    frames(11, 0.1);
    slow = true;
    expect(frames(63, 0.004)).toBeUndefined();
    frames(16, 0.08);
    expect(frames(79, 0.004)).toBe("complete");
    expect(finish()).toBe(true);
    expect(sent.filter((chunk) => typeof chunk === "string")).toHaveLength(2);
  });
  it("allows initial silence, a short pause and continued speech before ending once", () => {
    const { frames, sent, finish } = sampleTurn();
    expect(frames(65)).toBeUndefined();
    expect(sent).toHaveLength(0);
    frames(12, 0.08);
    expect(frames(30)).toBeUndefined();
    frames(9, 0.09);
    expect(frames(37)).toBeUndefined();
    expect(frames(1)).toBe("complete");
    expect(finish()).toBe(true);
    expect(finish(true)).toBe(false);
    expect(
      sent.filter((x) => typeof x === "string").map((x) => JSON.parse(x)),
    ).toEqual([{ activity_start: true }, { audio_end: true }]);
    expect(sent[1]).toBeInstanceOf(ArrayBuffer);
    expect(new Int16Array(sent[1]).every((x) => x === 0)).toBe(true);
  });
  it("rejects an isolated click and times out without sending an empty question", () => {
    const { frames, sent, finish } = sampleTurn();
    frames(1, 0.3);
    expect(frames(320, 0.002)).toBe("silent");
    expect(finish()).toBe(false);
    expect(sent).toHaveLength(0);
  });
  it("detects a pause over low background sound", () => {
    const { frames } = sampleTurn();
    frames(20, 0.12);
    expect(frames(40, 0.012)).toBe("complete");
  });
  it("keeps manual stopping and caps an uninterrupted recording", () => {
    const short = sampleTurn();
    short.frames(2, 0.02);
    expect(short.finish(true)).toBe(true);
    expect(short.frames(50)).toBeUndefined();
    expect(JSON.parse(short.sent.at(-1))).toEqual({ audio_end: true });
    expect(sampleTurn().frames(2820, 0.04)).toBe("complete");
  });
});
