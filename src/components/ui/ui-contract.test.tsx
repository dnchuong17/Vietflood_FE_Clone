import React from "react";
import { theme as antTheme } from "antd";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Button, buttonVariants } from "./button";
import { Input } from "./input";
import { Textarea } from "./textarea";
import { Select, SelectTrigger, SelectValue } from "./select";
import { Checkbox } from "./checkbox";
import { Switch } from "./switch";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "./card";
import { Badge } from "./badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./tabs";
import { Field, FieldLabel, FieldDescription, FieldError } from "./field";
import { Alert, AlertTitle, AlertDescription } from "./alert";
import { Skeleton } from "./skeleton";
import { OperationsBanner } from "./operations-banner";
import { DropdownMenu, DropdownMenuTrigger } from "./dropdown-menu";
import { SiteHeader } from "@/components/navigation/site-header";
import { AppShell } from "@/features/app-shell/components/app-shell";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";

const session = vi.hoisted(() => ({
  identity: { role: "citizen", displayName: "Nguyễn Thị Phương Thảo" } as { role: string; displayName: string } | null,
  pathname: "/bao-cao",
  restored: true,
}));
vi.mock("next/navigation", () => ({
  usePathname: () => session.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/features/auth/lib/use-auth-identity", () => ({
  useAuthIdentity: () => session.identity,
  useAuthIdentityState: () => ({ identity: session.identity, hasRestoredIdentity: session.restored }),
}));
vi.mock("@/components/feedback/global-alert-provider", () => ({ useGlobalAlert: () => ({ showAlert: vi.fn() }) }));
vi.mock("@/components/theme/theme-toggle", () => ({ ThemeToggle: () => <button type="button" aria-label="Giao diện" /> }));

vi.mock("@/components/motion/gsap-motion", () => ({
  prefersReducedMotion: () => true,
  MotionEnter: ({ children, className }: { children: React.ReactNode; className?: string }) => <div className={className}>{children}</div>,
  MotionPresence: ({ open, children }: { open: boolean; children: React.ReactNode }) => open ? <div>{children}</div> : null,
}));

const render = (element: React.ReactNode) => renderToStaticMarkup(element);
const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
const theme = (dark: boolean) => Object.fromEntries(
  [...css.split(dark ? ".dark {" : ":root {")[1].split("}")[0].matchAll(/--([\w-]+):\s*([^;]+);/g)]
    .map((match) => [match[1], match[2].trim()]),
);
describe("shared UI contract", () => {
  it("keeps default buttons primary, all existing variants and all sizes", () => {
    expect(render(<Button>Lưu</Button>)).toContain("ant-btn-primary");
    for (const variant of ["default", "secondary", "outline", "ghost", "destructive"] as const) {
      const html = render(<Button variant={variant} disabled type="submit">Lưu thay đổi</Button>);
      expect(html).toContain('disabled=""');
      expect(html).toContain('type="submit"');
      expect(html).toContain("Lưu thay đổi");
      expect(html).toContain("ant-btn");
      expect(html).not.toContain("shadow-");
    }
    for (const size of ["default", "sm", "lg", "icon"] as const) {
      expect(render(<Button size={size}>Lưu</Button>)).toContain(size === "lg" ? "ant-btn-lg" : size === "sm" ? "ant-btn-sm" : "ant-btn");
      expect(buttonVariants({ size })).not.toMatch(/min-h-|rounded|shadow/);
    }
  });

  it("keeps native size floors while allowing multiline action content", () => {
    const native = antTheme.getDesignToken();
    for (const [size,height] of [["sm",native.controlHeightSM],["default",native.controlHeight],["lg",native.controlHeightLG]] as const) {
      expect(render(<Button size={size}>Định vị tuyến đường cần đối chiếu thông tin</Button>)).toContain(`min-height:${height}px`);
      expect(buttonVariants({size})).toContain("h-auto");
      expect(buttonVariants({size})).toContain("whitespace-normal");
    }
  });

  it("preserves asChild link semantics and caller classes", () => {
    const html = render(<Button asChild variant="outline" className="custom-action"><a href="https://example.test/report">Báo cáo</a></Button>);
    expect(html).toMatch(/<a [^>]*href="https:\/\/example.test\/report"/);
    expect(html).toContain("ant-btn");
    expect(html).not.toContain("<button");
    expect(html).toContain("custom-action");
  });

  it("retains native input contracts, opaque surfaces, validation and focus", () => {
    const html = render(<><Input id="email" name="email" type="email" required defaultValue="user@example.test" aria-invalid /><Textarea name="notes" rows={4} defaultValue="Đường Nguyễn Thị Minh Khai" disabled /></>);
    expect(html).toContain('type="email"');
    expect(html).toContain("ant-input");
    expect(html).toContain('name="email"');
    expect(html).toContain('required=""');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('rows="4"');
    expect(html).toContain("Đường Nguyễn Thị Minh Khai");
    expect(html.match(/ant-input-outlined/g)).toHaveLength(2);
    expect(html).toContain("ant-input-status-error");
    expect(html).not.toContain("focus-visible:outline-ring");
    expect(html).not.toMatch(/(?:class="| )bg-transparent(?: |")/);
  });

  it("keeps select size, disabled and placeholder semantics", () => {
    const html = render(<Select disabled><SelectTrigger size="sm" aria-label="Tỉnh thành"><SelectValue placeholder="Chọn tỉnh thành" /></SelectTrigger></Select>);
    expect(html).toContain('role="combobox"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('disabled=""');
    expect(html).toContain("Chọn tỉnh thành");
    expect(html).toContain("ant-select-outlined");
  });

  it("retains checked, mixed and disabled choice states", () => {
    const html = render(<><Checkbox checked="indeterminate" aria-label="Chọn báo cáo" /><Switch checked size="sm" disabled aria-label="Thông báo" /></>);
    expect(html).toContain('aria-checked="mixed"');
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('disabled=""');
    expect(html).not.toContain("focus-visible:outline-ring");
  });

  it("renders flat readable cards without replacing caller content", () => {
    const html = render(<Card className="custom-panel"><CardHeader><CardTitle>Báo cáo hiện trường</CardTitle><CardDescription>Địa điểm và mức độ</CardDescription></CardHeader><CardContent>Nội dung</CardContent></Card>);
    expect(html).toContain("ant-card");
    expect(html).toContain("custom-panel");
    expect(html).toContain("ant-card-head");
    expect(html).toContain("ant-typography");
    expect(html).toContain("Địa điểm và mức độ");
    expect(html).not.toContain("shadow");
  });

  it("supports explicit native Card titles across server/client boundaries", () => {
    const html = render(<Card title={<div><h1>Đăng nhập</h1><p>Mô tả</p></div>}><CardContent><Input name="username" /></CardContent></Card>);
    expect(html).toContain('ant-card-head');
    expect(html.indexOf('Đăng nhập')).toBeLessThan(html.indexOf('ant-card-body'));
    expect(html).toContain('name="username"');
  });

  it.each(["default", "secondary", "outline", "success", "warning", "critical"] as const)("preserves badge variant %s", (variant) => {
    const html = render(<Badge variant={variant}>Trạng thái</Badge>);
    const color = { default: 'processing', secondary: 'default', outline: 'default', success: 'success', warning: 'warning', critical: 'error' }[variant];
    expect(html).toContain(`ant-tag-${color}`);
    expect(html).toContain('Trạng thái');
  });

  it("lets Ant own warning tag colors", () => {
    expect(render(<Badge variant="warning">Cảnh báo</Badge>)).toContain("ant-tag-warning");
    expect(css).not.toContain(".dark .ant-tag.vf-status-warning");
  });

  it("passes vertical orientation to Ant Design, retaining selected tab and panel semantics", () => {
    const html = render(<Tabs orientation="vertical" defaultValue="reports"><TabsList aria-label="Nội dung"><TabsTrigger value="reports">Báo cáo</TabsTrigger><TabsTrigger value="history" disabled>Lịch sử</TabsTrigger></TabsList><TabsContent value="reports">Chi tiết</TabsContent></Tabs>);
    expect(html).toContain('aria-orientation="vertical"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain("Chi tiết");
    expect(html).toContain("ant-tabs");
  });

  it("keeps labels, descriptions and deduplicated inline errors", () => {
    const html = render(<Field data-invalid><FieldLabel htmlFor="address">Địa chỉ</FieldLabel><Input id="address" aria-describedby="address-help" /><FieldDescription id="address-help">Nhập địa chỉ đầy đủ</FieldDescription><FieldError errors={[{ message: "Cần địa chỉ" }, { message: "Cần địa chỉ" }]} /></Field>);
    expect(html).toContain('for="address"');
    expect(html).toContain('aria-describedby="address-help"');
    expect(html).toContain('role="alert"');
    expect(html.match(/Cần địa chỉ/g)).toHaveLength(1);
  });

  it("preserves destructive alert semantics and truthful operations content", () => {
    const html = render(<><Alert variant="destructive"><AlertTitle>Không thể tải</AlertTitle><AlertDescription>Vui lòng thử lại</AlertDescription></Alert><OperationsBanner eyebrow="Hiện trường" title="Theo dõi báo cáo" description="Dữ liệu chưa xác minh"><Button>Thử lại</Button></OperationsBanner></>);
    expect(html).toContain('role="alert"');
    expect(html).toContain("ant-alert-error");
    expect(html).toContain('aria-label="Hiện trường"');
    expect(html).toContain("Dữ liệu chưa xác minh");
    expect(html).toContain("Thử lại");
  });

  it("keeps dropdown trigger semantics and reduced-motion skeletons", () => {
    const html = render(<><DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline">Thao tác</Button></DropdownMenuTrigger></DropdownMenu><Skeleton aria-hidden className="h-8" /></>);
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("motion-safe:animate-pulse");
    expect(css).toContain("prefers-reduced-motion: reduce");
  });

  it("names and describes confirmations and preserves pending/destructive actions", () => {
    const html = render(<ConfirmDialog isOpen title="Xóa báo cáo?" description="Không thể hoàn tác." danger isConfirming onConfirm={() => {}} onCancel={() => {}} />);
    expect(html).toContain('role="alertdialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby=');
    expect(html).toContain('aria-describedby=');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("ant-btn-dangerous");
    expect(html.match(/disabled=""/g)).toHaveLength(2);
    expect(render(<ConfirmDialog isOpen={false} title="Ẩn" description="Ẩn" onConfirm={() => {}} onCancel={() => {}} />)).toBe("");
  });

  it("keeps desktop/mobile destinations and active route names for citizens and relief", () => {
    for (const role of ["citizen", "relief"]) {
      session.identity = { role, displayName: "Nguyễn Thị Phương Thảo" };
      const html = render(<SiteHeader />);
      expect(html).toContain('aria-label="Điều hướng chính"');
      expect(html).toContain('aria-label="Thanh tab di động"');
      expect(html.match(/href="\/bao-cao"/g)).toHaveLength(2);
      expect(html.match(/aria-current="page"/g)).toHaveLength(2);
      expect(html).toContain(role === "citizen" ? 'href="/trang-chu"' : 'href="/cuu-tro"');
      expect(html).not.toContain("backdrop-blur");
    }
    session.identity = { role: "citizen", displayName: "Nguyễn Thị Phương Thảo" };
  });

  it("preserves guest login and keeps protected content out of unauthorized render", () => {
    session.identity = null;
    expect(render(<SiteHeader />)).toContain('href="/dang-nhap"');
    const html = render(<AppShell title="Báo cáo"><p>Protected content</p></AppShell>);
    expect(html).not.toContain("Protected content");
    expect(html).toContain("Đang kiểm tra quyền truy cập");
    session.identity = { role: "citizen", displayName: "Nguyễn Thị Phương Thảo" };
    expect(render(<AppShell allowedRoles={["relief"]}>Protected content</AppShell>)).not.toContain("Protected content");
  });

  it("renders compact task-first shell headers without route-entry motion", () => {
    const html = render(<AppShell title="Báo cáo hiện trường"><p>Nội dung</p></AppShell>);
    expect(html).toContain('class="workspace-header"');
    expect(html).toContain("workspace-title");
    expect(html).toContain("workspace-description");
    expect(html).toContain("Nội dung");
    expect(html).not.toContain("data-motion-policy");
  });

  it("defines the reusable workspace vocabulary and keeps operations/map compatibility", () => {
    for (const name of ["header", "title", "description", "section", "toolbar", "stack"]) {
      expect(css).toContain(`.workspace-${name} {`);
    }
    for (const name of ["operations-banner", "operations-surface", "operations-grid", "metric-tile", "map-workspace"]) {
      expect(css).toContain(`.${name} {`);
    }
    expect(css).not.toMatch(/(?:linear|radial)-gradient\(/);
    expect(css).toContain("--radius-sm: 4px");
    expect(css).toContain("--radius-md: 6px");
    expect(css).toContain("--radius-xl: 8px");
  });

  it.each([false, true])("matches Ant algorithm tokens in dark=%s", (dark) => {
    const t = theme(dark);
    const native = antTheme.getDesignToken({ algorithm: dark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm });
    expect(t.primary).toBe(native.colorPrimary);
    expect(t.foreground).toBe(native.colorText);
    expect(t.card).toBe(native.colorBgContainer);
    expect(t.input).toBe(native.colorBorder);
    expect(t.ring).toBe(native.colorPrimary);
    expect(css).not.toContain('.ant-btn { border-radius: 16px; }');
  });
});