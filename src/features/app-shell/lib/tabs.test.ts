import { describe, expect, it } from "vitest";

import { getDefaultRouteForRole, getTabsForRole } from "./tabs";

describe("role-aware app tabs", () => {
  it("shows citizen tabs for citizen users", () => {
    expect(getDefaultRouteForRole("citizen")).toBe("/trang-chu");
    expect(getTabsForRole("citizen").map((tab) => tab.href)).toEqual([
      "/trang-chu",
      "/chat",
      "/bao-cao",
      "/theo-doi",
      "/ho-so",
    ]);
  });

  it("shows operational tabs for relief users", () => {
    expect(getDefaultRouteForRole("relief")).toBe("/cuu-tro");
    expect(getTabsForRole("relief").map((tab) => tab.href)).toEqual([
      "/cuu-tro",
      "/chat",
      "/bao-cao",
      "/theo-doi",
      "/nguoi-dung",
      "/ho-so",
    ]);
  });

  it("hides private tracking from admin users", () => {
    expect(getDefaultRouteForRole("admin")).toBe("/cuu-tro");
    expect(getTabsForRole("admin").map((tab) => tab.href)).toEqual(
      getTabsForRole("relief").map((tab) => tab.href).filter(href => href !== "/theo-doi"),
    );
  });
  it("names both sides of private location sharing without widening role access", () => {
    expect(getTabsForRole("citizen").find(tab=>tab.href==="/theo-doi")?.label).toBe("Chia sẻ vị trí");
    expect(getTabsForRole("relief").find(tab=>tab.href==="/theo-doi")?.label).toBe("Yêu cầu vị trí");
    expect(getTabsForRole("admin").some(tab=>tab.href==="/theo-doi")).toBe(false);
  });

});