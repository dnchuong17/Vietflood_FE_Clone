import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const appShellSource = readFileSync(new URL("./app-shell.tsx", import.meta.url), "utf8");
const siteHeaderSource = readFileSync(
  new URL("../../../components/navigation/site-header.tsx", import.meta.url),
  "utf8",
);

describe("app navigation chrome", () => {
  it("renders mobile bottom tabs for role-aware navigation", () => {
    expect(siteHeaderSource).toContain('aria-label="Thanh tab di động"');
    expect(siteHeaderSource).toContain("fixed inset-x-0 bottom-0");
    expect(siteHeaderSource).toContain("lg:hidden");
  });

  it("reserves space for the fixed mobile bottom tabs", () => {
    expect(appShellSource).toContain("pb-[calc(max(6rem,var(--mobile-tab-height,0px))+env(safe-area-inset-bottom))]");
    expect(appShellSource).toContain("lg:pb-8");
  });

  it("keeps primary navigation in the desktop header", () => {
    expect(siteHeaderSource).toContain('aria-label="Điều hướng chính"');
    expect(siteHeaderSource).toContain("lg:flex");
    expect(siteHeaderSource).toContain("overflow-x-auto");
  });

  it("includes the dark-mode toggle and motion entry shell", () => {
    expect(siteHeaderSource).toContain("ThemeToggle");
    expect(appShellSource).toContain("<MotionEnter");
    expect(appShellSource).toContain("@/components/motion/gsap-motion");
  });

  it("shows BarLoader feedback while restoring protected route access", () => {
    expect(appShellSource).toContain("@/components/feedback/loading-bar");
    expect(appShellSource).toContain("<LoadingBar");
    expect(appShellSource).toContain('title="Đang kiểm tra quyền truy cập..."');
  });

  it("uses motion-safe animation on the shared site header", () => {
    expect(siteHeaderSource).toContain('from "@gsap/react"');
    expect(siteHeaderSource).toContain("useGSAP");
    expect(siteHeaderSource).toContain('data-motion="site-header"');
    expect(siteHeaderSource).toContain("prefers-reduced-motion");
  });

  it("shows BarLoader feedback during logout redirect", () => {
    expect(siteHeaderSource).toContain("@/components/feedback/loading-bar");
    expect(siteHeaderSource).toContain("<LoadingBar");
    expect(siteHeaderSource).toContain('title="Đang đăng xuất..."');
    expect(siteHeaderSource).toContain("window.setTimeout");
  });
});
