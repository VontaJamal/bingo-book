import { expect, it } from "vitest";
import { EMPTY } from "./board";
import { fourOf, toPattern, toSearch } from "./people";
import { SHOWS, START } from "./shows";

const anime = (id: number) => ({ id, title: `Show ${id}`, cover: `https://s4.anilist.co/${id}.jpg`, color: null, year: 2020, isSequel: false });

it("shows a Mt. Rushmore in its order, with a franchise under its own name", () => {
  const whole = { "anime-1": { label: "The Saga", ids: [1, 2], cover: null } };
  const { four } = fourOf([], EMPTY, { board: { four: ["anime-2", "anime-1"], whole }, seen: [anime(1), anime(2)] });
  expect(four.map(({ label }) => label)).toEqual(["Show 2", "The Saga"]);
});

it("shows nothing for someone who hasn't saved anything", () =>
  expect(fourOf([], EMPTY, { board: { four: null, whole: null }, seen: null })).toEqual({ four: [], graded: 0 }));

it("starts the owner from the list", () => {
  const { four, graded } = fourOf(SHOWS, START, { board: null, seen: [] });
  expect(four.map(({ name }) => name)).toEqual(START.four);
  expect(graded).toBe(SHOWS.length);
});

it("only takes text to search for, and not too much of it", () => {
  expect(toSearch("  Mika ")).toBe("Mika");
  expect(toSearch(["a", "b"])).toBe("");
  expect(toSearch("a".repeat(99))).toHaveLength(40);
});

it("doesn't let a search match everyone with % or _", () => expect(toPattern("50%_\\")).toBe("%50\\%\\_\\\\%"));

it("knows which anime each cover opens, also for a franchise", () => {
  const whole = { "anime-1": { label: "The Saga", ids: [1, 2], cover: null } };
  const { four } = fourOf([], EMPTY, { board: { four: ["anime-3", "anime-1"], whole }, seen: [anime(1), anime(3)] });
  expect(four.map((one) => one.anime)).toEqual([3, 1]);
  expect(fourOf(SHOWS, START, { board: null, seen: [] }).four.every((one) => one.anime !== null)).toBe(true);
});
