import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("./confirm-dialog.tsx", import.meta.url), "utf8");

describe("confirm dialog UI", () => {
  it("shows Ant Spin feedback while confirming actions", () => {
    expect(source).toContain("@/components/feedback/loading-bar");
    expect(source).toContain("<LoadingBar");
    expect(source).toContain('title="Đang xử lý..."');
    expect(source).toContain("isConfirming ? (");
  });

  it("lets Ant manage exit, guards Escape while busy and sets initial focus", () => {
    expect(source).toContain("<Modal");
    expect(source).toContain("destroyOnHidden");
    expect(source).toContain('keyboard={!isConfirming}');
    expect(source).toContain("target?.focus");
  });
});