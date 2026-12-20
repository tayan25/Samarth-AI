import { it, expect } from "vitest";
import { paise, summarize, monthRows } from "../src/features/ledger/report";
it("uses whole paise and rejects invalid amounts", () => {
  expect(paise("450.75")).toBe(45075);
  expect(paise("0.1")).toBe(10);
  for (const s of ["1.005", "-1", "1e3", "1,000", "0", "1000000000"])
    expect(paise(s)).toBe(0);
});
it("groups crop spelling variants and keeps losses", () => {
  const report = summarize([
    { kind: "expense", crop: "Rice ", amount_paise: 10001 },
    { kind: "sale", crop: "rice", amount_paise: 5000 },
    { kind: "sale", crop: "ধান", amount_paise: 15000 },
  ]);
  expect(report.total).toEqual({ expense: 10001, sale: 20000, net: 9999 });
  expect(report.crops[0].net).toBe(-5001);
  expect(report.crops.length).toBe(2);
});
it("paginates a December report through January and rejects partial results", async () => {
  const query = {
    from() {
      return this;
    },
    select() {
      return this;
    },
    eq(k, v) {
      expect(v).toBe("user");
      return this;
    },
    gte() {
      return this;
    },
    lt(k, v) {
      expect(v).toBe("2027-01-01");
      return this;
    },
    order() {
      return this;
    },
    range(n) {
      return { count: 2, data: [{ id: n }] };
    },
  };
  expect(await monthRows(query, "user", "2026-12")).toHaveLength(2);
  query.range = () => ({ count: 2, data: [] });
  await expect(monthRows(query, "user", "2026-12")).rejects.toThrow();
});
