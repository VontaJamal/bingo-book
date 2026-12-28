import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACCENTS, BRAND, contrast, isColor, shadesOf } from "./accent";

const PAGE = "#0b0b0d";
const PAPER = "#f3f1ea";
/** Six steps each of red, green and blue, from black to white */
const STEPS = ["00", "33", "66", "99", "cc", "ff"];
const MANY = STEPS.flatMap((red) => STEPS.flatMap((green) => STEPS.map((blue) => `#${red}${green}${blue}`)));

describe("the colors", () => {
  it("can be read in every shade, whatever someone picks", () => {
    for (const color of [...ACCENTS.map((one) => one.color), ...MANY]) {
      const shades = shadesOf(color);
      const accent = shades["--accent"];
      expect(contrast(accent, shades["--on-accent"]), color).toBeGreaterThanOrEqual(4.5);
      expect(contrast(accent, PAGE), color).toBeGreaterThanOrEqual(3.7);
      expect(contrast(accent, PAPER), color).toBeGreaterThanOrEqual(1.25);
      expect(contrast(shades["--accent-text"], PAGE), color).toBeGreaterThanOrEqual(4.5);
      expect(contrast(shades["--accent-on-paper"], PAPER), color).toBeGreaterThanOrEqual(3);
      expect(contrast(shades["--focus-on-accent"], accent), color).toBeGreaterThanOrEqual(3);
      for (const shade of Object.values(shades)) expect(isColor(shade), shade).toBe(true);
    }
  });

  it("shows the ones on offer as they are", () => {
    for (const { color } of ACCENTS) expect(shadesOf(color)["--accent"]).toBe(color);
  });

  it("knows a color from anything else", () => {
    for (const color of ["red", "#FFF000", "#fff", "#12345678", "#123456;x", null, 1]) expect(isColor(color)).toBe(false);
  });
});

it("leaves the red to the brand and the landing page", () => {
  const styles = globSync("app/**/*.css").filter((path) => !path.includes("landing"));
  const reds = styles.flatMap((path) => readFileSync(path, "utf8").split("\n").filter((line) => line.includes(BRAND)));
  expect(reds).toEqual([expect.stringContaining(`--brand: ${BRAND}`)]);
});
