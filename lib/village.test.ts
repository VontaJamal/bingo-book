import { expect, it } from "vitest";
import { EMPTY } from "./board";
import { fourOf, toCode } from "./village";
import { SHOWS, START } from "./shows";

const anime = (id: number) => ({ id, title: `Show ${id}`, cover: `https://s4.anilist.co/${id}.jpg`, color: null, year: 2020, isSequel: false });

it("shows a Mt. Rushmore in its order, with a franchise under its own name", () => {
  const whole = { "anime-1": { label: "The Saga", ids: [1, 2], cover: null } };
  const { four } = fourOf([], EMPTY, { board: { four: ["anime-2", "anime-1"], whole }, seen: [anime(1), anime(2)] });
  expect(four.map(({ label }) => label)).toEqual(["Show 2", "The Saga"]);
});

it("shows nothing for someone who hasn't saved anything", () =>
  expect(fourOf([], EMPTY, { board: { four: null, whole: null }, seen: null })).toEqual({ four: [], favorite: null, graded: 0 }));

it("starts the owner from the list", () => {
  const { four, graded } = fourOf(SHOWS, START, { board: null, seen: [] });
  expect(four.map(({ name }) => name)).toEqual(START.four);
  expect(graded).toBe(SHOWS.length);
});

it.each([["K7M2Q", "K7M2Q"], [" k7m2q ", "K7M2Q"], ["ID: K7M-2Q", "K7M2Q"], ["id k7m2q", "K7M2Q"], ["Ｋ７Ｍ２Ｑ", "K7M2Q"], ["K7M2", null], ["K7M2QQ", null], ["K7M2O", null], ["K7M21", null], ["482913067", null], ["Mika", null]])("reads %j as an ID", (typed, code) =>
  expect(toCode(typed)).toBe(code));

it("knows which anime each cover opens, also for a franchise", () => {
  const whole = { "anime-1": { label: "The Saga", ids: [1, 2], cover: null } };
  const { four } = fourOf([], EMPTY, { board: { four: ["anime-3", "anime-1"], whole }, seen: [anime(1), anime(3)] });
  expect(four.map((one) => one.anime)).toEqual([3, 1]);
  expect(four.map((one) => one.isFranchise)).toEqual([false, true]);
  expect(fourOf(SHOWS, START, { board: null, seen: [] }).four.find(({ name }) => name === "Naruto (franchise)")?.anime).toBe(20);
});

it("shows the favorite and why, as the franchise it was picked for", () => {
  const favorite = { name: "anime-1", whole: { label: "The Saga", ids: [1, 2], cover: null }, why: "It has everything." };
  const of = (board: object) => fourOf([], EMPTY, { board: { four: ["anime-3"], whole: null, ...board }, seen: [anime(1), anime(3)] }).favorite;
  expect(of({ favorite })).toEqual({ label: "The Saga", isFranchise: true, why: "It has everything." });
  expect(of({ favorite: { name: "anime-3" } })).toEqual({ label: "Show 3", isFranchise: false, why: null });
  // While it's on Mt. Rushmore, what it stands for there counts.
  expect(of({ favorite, four: ["anime-1"] })?.label).toBe("Show 1");
  expect(of({})).toBeNull();
});
