import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const layoutSource = readFileSync(new URL("../../app/layout.tsx", import.meta.url), "utf8");
const globalsSource = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
const themeProviderPath = new URL("./theme-provider.tsx", import.meta.url);
const themeTogglePath = new URL("./theme-toggle.tsx", import.meta.url);

describe("dark-mode theme shell", () => {
  it("wraps the app with theme and tooltip providers", () => {
    expect(layoutSource).toContain("ThemeProvider");
    expect(layoutSource).toContain("TooltipProvider");
    expect(layoutSource).toContain("defaultTheme=\"system\"");
    expect(layoutSource).toContain("suppressHydrationWarning");
  });

  it("defines VietFlood semantic tokens for both light and dark mode", () => {
    const light = globalsSource.split(":root {")[1].split("}")[0];
    const dark = globalsSource.split(".dark {")[1].split("}")[0];
    expect(light).toContain("--primary: #1677ff");
    expect(light).toContain("--background: #f5f5f5");
    expect(globalsSource).toContain("--success: #52c41a");
    expect(globalsSource).toContain("--warning: #faad14");
    expect(dark).toContain("--primary: #1668dc");
    expect(dark).toContain("--background: #000000");
  });

  it("bridges legacy Tailwind slate utilities into dark mode", () => {
    expect(globalsSource).toContain(".dark :where(.bg-white)");
    expect(globalsSource).toContain(".dark :where(.text-slate-950)");
    expect(globalsSource).toContain(".dark :where(.border-slate-200)");
  });

  it("exposes a Ant Design theme toggle", () => {
    expect(existsSync(themeProviderPath)).toBe(true);
    expect(existsSync(themeTogglePath)).toBe(true);

    const toggleSource = readFileSync(themeTogglePath, "utf8");
    expect(toggleSource).toContain("useTheme");
    expect(toggleSource).toContain("DropdownMenu");
    expect(toggleSource).toContain("aria-label=\"Đổi giao diện\"");
  });
});