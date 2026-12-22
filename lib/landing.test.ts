import { expect, test } from "vitest";
import catalog from "../data/catalog.json";
import { EMPTY } from "./board";
import type { Anime, SavedCategory } from "./catalog";
import { forLanding, hasSomething, toGrade, withPicks } from "./landing";
import { NOTHING } from "./saved-data";
import { collect, toLarge } from "./shows";

const anime = (id: number): Anime => ({ id, title: `Show ${id}`, cover: "", color: null, year: 2000, isSequel: false });
const four = [1, 2, 3, 4].map(anime);

test("picks land on Mt. Rushmore and grades in the rankings", () => {
  const saved = withPicks(NOTHING, { four, graded: [{ anime: anime(5), grade: "A-" }] });
  const { board, shows } = collect([], EMPTY, saved);
  expect(board.four).toEqual(["anime-1", "anime-2", "anime-3", "anime-4"]);
  expect(board.grades).toEqual({ "anime-5": "A-" });
  expect(shows).toHaveLength(5);
});

test("nothing from before is replaced", () => {
  const before = withPicks(NOTHING, { four: [anime(9)], graded: [{ anime: anime(5), grade: "S" }] });
  const { board, seen } = withPicks(before, { four, graded: [{ anime: anime(5), grade: "F" }] });
  expect(board?.four).toEqual(["anime-9", "anime-1", "anime-2", "anime-3"]);
  expect(board?.grades["anime-5"]).toBe("S");
  expect(new Set(seen.map(({ id }) => id)).size).toBe(seen.length);
});

test("keeping the same picks twice changes nothing", () => {
  const picks = { four, graded: [{ anime: anime(5), grade: "B+" as const }] };
  const once = withPicks(NOTHING, picks);
  expect(withPicks(once, picks)).toEqual(once);
});

test("an empty browser gets the landing page, and any pick counts as something", () => {
  expect(hasSomething(NOTHING)).toBe(false);
  expect(hasSomething({ ...NOTHING, board: EMPTY })).toBe(false);
  expect(hasSomething({ ...NOTHING, watch: [anime(1)] })).toBe(true);
  expect(hasSomething(withPicks(NOTHING, { four: [anime(1)], graded: [] }))).toBe(true);
});

test("the real catalog fills every part of the page", () => {
  const { popular, genres } = forLanding(catalog as unknown as Record<string, SavedCategory>);
  expect(popular).toHaveLength(48);
  expect(genres.every(({ anime }) => anime.length === 4)).toBe(true);
  expect(genres.find(({ id }) => id === "isekai")?.anime.map(({ title }) => title)).not.toContain("Bleach");
  const ids = genres.flatMap(({ anime }) => anime.map(({ id }) => id));
  expect(new Set(ids).size).toBe(ids.length);
  const next = toGrade(popular, popular.slice(0, 4));
  expect(next).toHaveLength(8);
  expect(next.some(({ id }) => popular.slice(0, 4).some((one) => one.id === id))).toBe(false);
});

test("a cover without a bigger picture keeps its own address", () => {
  const at = "https://s4.anilist.co/file/anilistcdn/media/anime/cover";
  expect(toLarge(`${at}/medium/bx1535-4r88a1tsBEIz.jpg`)).toBe(`${at}/large/bx1535-4r88a1tsBEIz.jpg`);
  for (const file of ["b20605-k665mVkSug8D.jpg", "1117.jpg"]) expect(toLarge(`${at}/medium/${file}`)).toBe(`${at}/medium/${file}`);
});
