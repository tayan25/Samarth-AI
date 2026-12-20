import { it, expect } from "vitest";
import { cases } from "../src/features/plant-photo/recovery";
it("compares consecutive observations only for the same crop and plant", () => {
  const row = { crop: "Tomato", plant: "Roof", damage: 1 };
  const groups = cases([
    { ...row, damage: 2 },
    { ...row, crop: "Mint" },
    { ...row, plant: "roof " },
    row,
    { ...row, damage: 3 },
  ]);
  expect(groups[0].map((r) => r.trend)).toEqual([
    "More damage reported",
    "No change in rating",
    "Less damage reported",
    "First observation",
  ]);
  expect(groups[1][0].trend).toBe("First observation");
});
