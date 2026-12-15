import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import manifest from "./manifest";

function pngSize(file: string) {
  const data = readFileSync(new URL(file, import.meta.url));
  return `${data.readUInt32BE(16)}x${data.readUInt32BE(20)}`;
}

it("ships matching home screen icons and a maskable variant", () => {
  const icons = manifest().icons ?? [];
  expect(icons.map(icon => icon.sizes)).toEqual(["192x192", "512x512", "512x512"]);
  expect(icons.some(icon => icon.purpose === "maskable")).toBe(true);
  for (const icon of icons) {
    expect(pngSize(`../../public${icon.src}`)).toBe(icon.sizes);
  }
  expect(pngSize("./apple-icon.png")).toBe("180x180");
});

it("includes small and high-density browser tab icons", () => {
  const ico = readFileSync(new URL("./favicon.ico", import.meta.url));
  const sizes = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico[6 + 16 * i]);
  expect(sizes).toEqual(expect.arrayContaining([16, 32, 48]));
});
