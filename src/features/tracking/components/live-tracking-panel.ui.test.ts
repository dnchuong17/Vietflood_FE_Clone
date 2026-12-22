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
  it("uses native Ant Input without changing the six-digit string contract", () => {
    expect(source).toContain('@/components/ui/input');
    expect(source).toContain('<Input name="code"');
    expect(source).toContain('pattern="[0-9]{6}"');
    expect(source).toContain('maxLength={6}');
    expect(source).toContain('setCode("")');
    expect(source).toContain('onVerify={tracking.verify}');
    expect(source).not.toContain('<input');
  });

  it("explains request and approval before a pending session exists", () => {
    expect(source).toContain('data-testid="tracking-guide"');
    expect(source.indexOf('{session &&')).toBeLessThan(source.indexOf('data-testid="tracking-guide"'));
    for(const copy of ['Cách nhận và duyệt yêu cầu','Cách gửi yêu cầu vị trí','GPS chưa bật chỉ vì mở trang','Không thể gửi yêu cầu khi danh sách trống','hiện chưa thể gửi hoặc nhận yêu cầu']) expect(source).toContain(copy);
  });

  it("identifies the tracked report, not the receiving rescuer, in active relief mode", () => {
    expect(source).toContain('Đang theo dõi báo cáo #${session.reportId}');
    expect(source).not.toContain('Đang theo dõi ·');
  });

});
