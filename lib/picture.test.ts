import { expect, it } from "vitest";
import { crop, type Fours, picturesOf, wrap } from "./picture";

const some = (count: number, isManga = false) => Array.from({ length: count }, (_, i) => ({ label: `${i}`, cover: null, isManga }));
const fours = (anime: number, manga: number, ever: number): Fours => ({ anime: some(anime), manga: some(manga, true), ever: some(ever) });

it.each([
  [fours(4, 4, 4), ["both", "anime", "manga", "ever"]],
  [fours(4, 4, 0), ["both", "anime", "manga"]],
  [fours(4, 3, 0), ["anime"]],
  [fours(0, 4, 0), ["manga"]],
  [fours(3, 0, 2), []],
])("only makes pictures of whole fours", (from, kinds) => expect(picturesOf(from, 4)).toEqual(kinds));

it("cuts a cover to the box without stretching it", () => {
  expect(crop({ width: 460, height: 650 }, { width: 230, height: 230 }, [0.5, 0])).toEqual({ x: 0, y: 0, width: 460, height: 460 });
  expect(crop({ width: 400, height: 400 }, { width: 100, height: 200 }, [1, 0.5])).toEqual({ x: 200, y: 0, width: 200, height: 400 });
});

it("breaks a title into lines, and says when it goes on", () => {
  const measure = (line: string) => line.length;
  expect(wrap("Yu Yu Hakusho", 7, 3, measure)).toEqual(["Yu Yu", "Hakusho"]);
  expect(wrap("The Apothecary Diaries of Maomao", 10, 2, measure)).toEqual(["The", "Apothecar…"]);
  expect(wrap("Fullmetal Alchemist Brotherhood", 10, 2, measure)).toEqual(["Fullmetal", "Alchemist…"]);
});
