import { expect, it } from "vitest";
import { EMPTY } from "./board";
import { fourOf, sayCode, toCode } from "./village";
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

it.each([["482913067", "482913067"], [" 482 913 067 ", "482913067"], ["ID: 482-913-067", "482913067"], ["４８２９１３０６７", "482913067"], ["48291306", null], ["4829130670", null], ["Mika", null]])("reads %j as an ID", (typed, code) =>
  expect(toCode(typed)).toBe(code));

it("says an ID in threes", () => expect(sayCode("482913067")).toBe("482 913 067"));

it("knows which anime each cover opens, also for a franchise", () => {
  const whole = { "anime-1": { label: "The Saga", ids: [1, 2], cover: null } };
  const { four } = fourOf([], EMPTY, { board: { four: ["anime-3", "anime-1"], whole }, seen: [anime(1), anime(3)] });
  expect(four.map((one) => one.anime)).toEqual([3, 1]);
  expect(four.map((one) => one.isFranchise)).toEqual([false, true]);
  expect(fourOf(SHOWS, START, { board: null, seen: [] }).four.find(({ name }) => name === "Naruto (franchise)")?.anime).toBe(20);
});
