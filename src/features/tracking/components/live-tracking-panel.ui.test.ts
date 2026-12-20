import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("./live-tracking-panel.tsx", import.meta.url), "utf8");
const store = readFileSync(new URL("../store/tracking-store.ts", import.meta.url), "utf8");

describe("live tracking panel", () => {
  it("shows who receives GPS, report, expiry, all consent options and stop", () => {
    for (const text of ["session.rescuerName", "session.reportId", "remaining", "Từ chối",
      "Chia sẻ ngay", "Xác minh bằng mã", "Dừng chia sẻ"]) expect(source).toContain(text);
  });
  it("uses only the authenticated tracking namespace, without legacy snapshots", () => {
    expect(store).toContain(".origin}/tracking");
    expect(store).toContain("auth: { token }");
    expect(store).toContain("reconnection: false");
    expect(store + source).not.toMatch(/request-locations|tracking\/locations|user-disconnected|applyTrackingSnapshot/);
  });
});
