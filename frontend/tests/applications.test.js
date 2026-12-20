import { expect, it } from "vitest";
import {
  due,
  programs,
  suggestedProgram,
} from "@/features/applications/programs";

it("suggests from the latest answer or its sources, never a user link", () => {
  expect(suggestedProgram([{ role: "user", text: "PM Kisan" }], "loan")).toBe(
    "loan",
  );
  expect(suggestedProgram([{ text: "মুদ্রা ঋণ" }], "loan")).toBe("mudra");
  expect(suggestedProgram([{ text: "पीएम किसान" }], "scheme")).toBe("pmkisan");
  expect(
    suggestedProgram(
      [{ text: "MUDRA" }, { text: "PM-KISAN and MUDRA" }],
      "scheme",
    ),
  ).toBe("scheme");
  expect(
    suggestedProgram(
      [{ evidence: [{ sources: [{ url: "https://pmkisan.gov.in/" }] }] }],
      "scheme",
    ),
  ).toBe("pmkisan");
  expect(Object.values(programs).map((p) => new URL(p.url).hostname)).toEqual([
    "pmkisan.gov.in",
    "www.jansamarth.in",
    "www.myscheme.gov.in",
    "www.jansamarth.in",
  ]);
});
it("shows only opted-in, open checklists due today or earlier", () => {
  const rows = [
    { remind_on: null },
    { remind_on: "2026-12-14" },
    { remind_on: "2026-12-13", stage: "submitted" },
    { remind_on: "2026-12-15" },
    { remind_on: "2026-12-14", stage: "closed" },
  ];
  expect(due(rows, "2026-12-14")).toEqual(rows.slice(1, 3));
});
