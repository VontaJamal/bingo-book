import { describe, expect, it } from "vitest";
import { clearOf, padFor } from "./grade-pad";

const screen = { width: 1440, height: 900 };

describe("where the grades open", () => {
  it("is right beside the cover, wherever it's picked up, and all on the screen", () => {
    for (const size of [screen, { width: 1280, height: 640 }, { width: 820, height: 1180 }]) {
      for (let x = 10; x < size.width; x += 50) {
        for (let y = 10; y < size.height; y += 50) {
          const pad = padFor({ x, y }, size, false);
          expect(pad.shape).toBe("upright");
          expect(pad.x).toBeGreaterThanOrEqual(0);
          expect(pad.y).toBeGreaterThanOrEqual(0);
          expect(pad.x + pad.width).toBeLessThanOrEqual(size.width);
          expect(pad.y + pad.height).toBeLessThanOrEqual(size.height);
          // The cover starts beside them, so picking it up neither chooses a grade nor moves it.
          expect(clearOf(pad, { x, y })).toEqual({ x, y });
          expect(Math.min(Math.abs(x - pad.x), Math.abs(x - pad.x - pad.width))).toBeLessThan(70);
        }
      }
    }
  });

  it("leaves the other spots free for a cover from Mt. Rushmore", () => {
    expect(padFor({ x: 700, y: 400 }, screen, true)).toMatchObject({ shape: "sideways", coverOn: "above", y: 700 });
    expect(padFor({ x: 700, y: 760 }, screen, true)).toMatchObject({ shape: "sideways", coverOn: "below", y: 8 });
  });

  it("lies down in a window too narrow for it to stand beside the cover", () => {
    const pad = padFor({ x: 195, y: 300 }, { width: 390, height: 844 }, false);
    expect(pad).toMatchObject({ shape: "sideways", x: 8, width: 374 });
  });
});

describe("the cover near the grades", () => {
  const pad = padFor({ x: 1000, y: 450 }, screen, false);

  it("waits beside them while the pointer is on one", () => {
    const on = clearOf(pad, { x: pad.x + 20, y: 450 });
    expect(on.x - 52).toBeGreaterThan(pad.x + pad.width);
    expect(on.y).toBe(450);
  });

  it("doesn't jump when the pointer moves on and off them", () => {
    const edge = pad.x + pad.width;
    expect(clearOf(pad, { x: edge - 2, y: 450 })).toEqual(clearOf(pad, { x: edge + 2, y: 450 }));
  });
});
