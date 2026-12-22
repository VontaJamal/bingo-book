import { expect, it } from "vitest";
import { toHandle } from "./handle";

it.each([["Mika Sato", "mika-sato"], ["  Zoë!! ", "zoe"], ["美香", "美香"], ["a".repeat(60), "a".repeat(30)]])("turns %s into %s", (name, handle) =>
  expect(toHandle(name)).toBe(handle));

it("adds a number when the first one is taken, or when the name has no letters", () => {
  expect(toHandle("Mika", 1)).toMatch(/^mika-\d{4}$/);
  expect(toHandle("!!!")).toMatch(/^fan-\d{4}$/);
});
