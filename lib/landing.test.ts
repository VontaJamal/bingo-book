import { expect, test } from "vitest";
import catalog from "../data/catalog.json";
import { EMPTY } from "./board";
import type { Anime, SavedCategory } from "./catalog";
import { forLanding, picksOf, savePicks, toGrade, withWhole } from "./landing";
import { NOTHING } from "./saved-data";
import { collect, toLarge } from "./shows";

const anime = (id: number): Anime => ({ id, title: `Show ${id}`, cover: "", color: null, year: 2000, isSequel: false });
const four = [1, 2, 3, 4].map(anime);

test("picks land on Mt. Rushmore and grades in the rankings", () => {
  const saved = savePicks(NOTHING, { four, graded: [{ anime: anime(5), grade: "A-" }], whole: {} });
  const { board, shows } = collect([], EMPTY, saved);
  expect(board.four).toEqual(["anime-1", "anime-2", "anime-3", "anime-4"]);
  expect(board.grades).toEqual({ "anime-5": "A-" });
  expect(shows).toHaveLength(5);
});

test("what was saved comes back the same", () => {
  const picks = { four, graded: [{ anime: anime(5), grade: "B+" as const }], whole: { "anime-2": { label: "Shows", ids: [2, 22], cover: null } } };
  const saved = savePicks(NOTHING, picks);
  expect(picksOf(saved)).toEqual(picks);
  expect(savePicks(saved, picks)).toEqual(saved);
  expect(picksOf(NOTHING)).toEqual({ four: [], graded: [], whole: {} });
});

test("one that stands for its franchise carries that name into the rankings", () => {
  const whole = { "anime-2": { label: "Shows", ids: [2, 22], cover: null } };
  const { shows } = collect([], EMPTY, savePicks(NOTHING, { four, graded: [], whole }));
  expect(shows.map(({ label, isFranchise }) => [label, isFranchise])).toEqual([["Show 1", false], ["Shows", true], ["Show 3", false], ["Show 4", false]]);
});

test("a pick gets its franchise once that's found, unless it was taken off by then", () => {
  const saga = { label: "Shows", ids: [2, 22], cover: null };
  const picks = { four: [null, anime(2)], graded: [], whole: {} };
  expect(withWhole(picks, 2, saga)).toEqual({ ...picks, whole: { "anime-2": saga } });
  expect(withWhole(picks, 3, saga)).toBe(picks);
});

test("taking something off removes it, and leaves the rest of the list alone", () => {
  const before = savePicks({ ...NOTHING, seen: [anime(9)], watch: [anime(8), anime(2)] }, { four, graded: [{ anime: anime(5), grade: "S" }], whole: { "anime-1": { label: "Shows", ids: [1, 11], cover: null } } });
  const after = savePicks(before, { four: four.slice(1), graded: [], whole: {} });
  expect(after.board).toEqual({ four: ["anime-2", "anime-3", "anime-4"], grades: {}, was: {} });
  expect(after.seen.map(({ id }) => id)).toEqual([9, 2, 3, 4]);
  expect(after.watch.map(({ id }) => id)).toEqual([8]);
});

test("the real catalog fills every part of the page", () => {
  const { popular, genres, kinds } = forLanding(catalog as unknown as Record<string, SavedCategory>);
  expect(popular).toHaveLength(48);
  expect(genres.every(({ anime }) => anime.length === 4)).toBe(true);
  expect(genres.find(({ id }) => id === "isekai")?.anime.map(({ title }) => title)).not.toContain("Bleach");
  const ids = genres.flatMap(({ anime }) => anime.map(({ id }) => id));
  expect(new Set(ids).size).toBe(ids.length);
  const next = toGrade(popular, popular.slice(0, 4), kinds);
  expect(next).toHaveLength(8);
  expect(next.some(({ id }) => popular.slice(0, 4).some((one) => one.id === id))).toBe(false);
});

test("a cover without a bigger picture keeps its own address", () => {
  const at = "https://s4.anilist.co/file/anilistcdn/media/anime/cover";
  expect(toLarge(`${at}/medium/bx1535-4r88a1tsBEIz.jpg`)).toBe(`${at}/large/bx1535-4r88a1tsBEIz.jpg`);
  for (const file of ["b20605-k665mVkSug8D.jpg", "1117.jpg"]) expect(toLarge(`${at}/medium/${file}`)).toBe(`${at}/medium/${file}`);
});

test("shows to grade go with the four, and the ones people argue about lead without any", () => {
  const { popular, kinds } = forLanding(catalog as unknown as Record<string, SavedCategory>);
  const named = (...titles: string[]) => titles.map((title) => popular.find((one) => one.title === title)!);
  const [first] = toGrade(popular, [], kinds);
  expect(first?.title).toBe("Attack on Titan");

  const romantic = toGrade(popular, named("A Silent Voice", "Your Name."), kinds);
  expect(romantic.slice(0, 4).every(({ id }) => kinds[id]?.includes("romance"))).toBe(true);
  // A show that isn't among the popular ones says nothing, so it changes nothing.
  expect(toGrade(popular, [anime(999_999)], kinds)).toEqual(toGrade(popular, [], kinds));
});
