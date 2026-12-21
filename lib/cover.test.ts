import { expect, it } from "vitest";
import { isPicture } from "./cover";

it("knows a real cover from a missing one", () => {
  expect(isPicture("https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx1-a.jpg")).toBe(true);
  expect(isPicture("https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/default.jpg")).toBe(false);
  expect(isPicture(undefined)).toBe(false);
});
