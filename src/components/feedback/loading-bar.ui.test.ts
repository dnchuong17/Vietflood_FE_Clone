import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("./loading-bar.tsx", import.meta.url), "utf8");

describe("loading bar UI", () => {
  it("uses Ant Spin with semantic loading markup", () => {
    expect(source).toContain('import { Spin } from "antd"');
    expect(source).toContain("<Spin");
    expect(source).toContain('aria-hidden="true"');
    expect(source).toContain('role="status"');
    expect(source).toContain('aria-live="polite"');
  });
});