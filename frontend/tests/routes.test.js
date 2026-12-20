import { describe, expect, it } from "vitest";
import { legacyPaths, legacyRedirect } from "@/config/paths";

const redirect = (path) => legacyRedirect(new URL(path, "https://example.test"));

describe("legacy bookmarks", () => {
  it("routes both old URL formats without changing clean URLs", () => {
    for (const [oldPath, route] of Object.entries(legacyPaths)) {
      expect(redirect(oldPath)).toBe(route);
      expect(redirect("/frontend" + oldPath)).toBe(route);
      expect(redirect(route)).toBeNull();
    }
    expect(redirect("/frontend/")).toBe("/");
    expect(redirect("/pages/unknown.html")).toBeNull();
  });

  it("keeps callback parameters and in-page links intact", () => {
    expect(redirect("/frontend/pages/login.html?code=a%2Bb#state")).toBe(
      "/login?code=a%2Bb#state",
    );
    expect(redirect("/samarthAI.html#services")).toBe("/dashboard#services");
  });
});
