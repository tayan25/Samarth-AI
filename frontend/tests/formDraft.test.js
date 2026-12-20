import { it, expect } from "vitest";
import {
  forms,
  applyDraft,
  parseAnswer,
} from "../src/features/business/services/formDraft";
const amount = forms.loan[1];
it("interprets rupees and exact localized answers conservatively", () => {
  for (const phrase of [
    "दो लाख रुपये",
    "२ लाख",
    "২ লক্ষ টাকা",
    "2,00,000",
    "200000",
  ])
    expect(parseAnswer(amount, phrase)).toBe(amount.options[2]);
  expect(parseAnswer(forms.loan[5], "হ্যাঁ")).toBe("Yes");
  expect(
    parseAnswer(forms.loan[3], "দোকান", (v) => (v === "Shop" ? "দোকান" : v)),
  ).toBe("Shop");
  for (const phrase of [
    "2",
    "5 lakh",
    "1,20",
    "5 or 10 lakh",
    "five percent",
    "0",
    "-5000",
    "1 acre",
    "",
  ])
    expect(parseAnswer(amount, phrase)).toBe("");
});
it("only applies checked, current, allowed proposals", () => {
  const state = { revision: 1, values: { location: "Town" } };
  const row = {
    id: "loan-purpose",
    source: "manual",
    value: "Buying equipment",
    confirmed: true,
  };
  const draft = {
    formId: "loan",
    revision: 1,
    rows: [row, { ...row, id: "location", value: "Village", confirmed: false }],
  };
  const result = applyDraft("loan", state, draft);
  expect(result.values).toEqual({
    location: "Town",
    "loan-purpose": "Buying equipment",
  });
  expect(result.undo).toEqual({ location: "Town" });
  expect(applyDraft("loan", result, draft)).toBeNull();
  expect(applyDraft("business", state, draft)).toBeNull();
  for (const change of [
    { id: "otp" },
    { id: "consent" },
    { source: "document" },
    { value: "fake" },
    { confirmed: false },
  ]) {
    expect(
      applyDraft("loan", state, { ...draft, rows: [{ ...row, ...change }] }),
    ).toBeNull();
  }
});
