import { existsSync, readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import LandingPage from "./page";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/auth/lib/use-auth-identity", () => ({
  useAuthIdentityState: () => ({ identity: null, hasRestoredIdentity: true }),
}));

const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
const motionSourceUrl = new URL(
  "../components/motion/landing-motion.tsx",
  import.meta.url,
);

describe("landing page UI", () => {
  it("separates the map from the phone demo", () => {
    const html = renderToStaticMarkup(createElement(LandingPage));
    const hero = html.split("<main")[1].split("</section>")[0];
    expect(hero.match(/href="\/trang-chu"/g)).toHaveLength(1);
    expect(hero.indexOf("Mở bản đồ hiện trường")).toBeGreaterThan(0);
    expect(hero.indexOf("Mở bản đồ hiện trường")).toBeLessThan(hero.indexOf('href="/dang-nhap"'));
    expect(hero).toContain('data-testid="landing-operations-preview"');
    expect(hero).toContain("không phải dữ liệu trực tiếp");
    expect(hero).toContain("phone-welcome.webp");
    expect(hero).not.toContain("Bắt đầu dùng thử");
    expect(hero).not.toContain("Tạo tài khoản mẫu");
    expect(hero).not.toContain('type="password"');
    expect(hero).not.toContain('aria-label="Xem bản đồ hiện trường"');
    expect(hero).toContain("Màn hình chào mừng");
    expect(hero).toContain("data-phone-artwork");
    expect(hero).not.toContain("<canvas");
  });

  it("uses the shared theme toggle and semantic background tokens", () => {
    expect(source).toContain("ThemeToggle");
    expect(source).toContain("bg-background");
    expect(source).toContain("text-foreground");
  });

  it("uses shared GSAP primitives for the landing animation pass", () => {
    expect(source).toContain("@/components/motion/landing-motion");
    expect(source).toContain("LandingHeroMotion");
    expect(source).toContain("LandingReveal");
    expect(source).toContain("LandingStagger");
    expect(source).toContain("LandingMotionItem");
    expect(source).toContain("LandingProgressBar");
  });

  it("keeps landing animations compatible with reduced motion", () => {
    expect(existsSync(motionSourceUrl)).toBe(true);

    const motionSource = readFileSync(motionSourceUrl, "utf8");

    expect(motionSource).toContain("useGSAP");
    expect(motionSource).toContain("prefers-reduced-motion");
    expect(motionSource).toContain("scrollTrigger");
  });

  it("never hides essential landing content while animation frames are paused", () => {
    const motionSource = readFileSync(motionSourceUrl, "utf8");
    expect(motionSource).not.toContain("autoAlpha: 0");
    expect(source).toContain("PhoneArtwork");
    expect(source).not.toContain("#214");
    expect(source).not.toContain("đang trực tuyến");
    expect(source).toContain("overflow-x-clip");
  });
});