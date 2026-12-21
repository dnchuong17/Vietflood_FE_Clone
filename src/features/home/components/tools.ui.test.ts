import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const source=readFileSync(new URL("./tools.tsx",import.meta.url),"utf8");
describe("native map controls",()=>{
  it("uses Ant Radio and the existing shared Switch",()=>{
    expect(source).toContain('Radio.Group');expect(source).toContain('Radio.Button');
    expect(source).toContain('@/components/ui/switch');
  });
  it("keeps native sizing/skin with layout-only wrapping",()=>{
    const controls=source.slice(source.indexOf('{OVERLAYS.map'),source.indexOf('</Radio.Group>'));
    expect(controls).not.toMatch(/min-h-11|rounded-lg!|border-s!|before:hidden!|text-xs|font-semibold/);
    expect(controls).toContain('minHeight: token.controlHeight');
    expect(controls).toContain('height: "auto"');
    expect(source).toContain('flex flex-wrap gap-y-2');
  });
  it("preserves overlay, statistics and native radio group contracts",()=>{
    expect(source).toContain('name="map-overlay"');
    expect(source).toContain('value={state.overlay}');
    expect(source).toContain('type: "setOverlay", payload: target.value');
    expect(source).toContain('type: "setWeatherStatsVisibility", payload');
    expect(source).toContain('htmlFor="weather-statistics"');
  });
});
