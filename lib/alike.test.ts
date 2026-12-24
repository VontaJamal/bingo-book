import { describe, expect, it } from "vitest";
import { type Asked, compare, rankedOf, readAsked, toAsked } from "./alike";
import { EMPTY } from "./board";
import { toIds } from "./village";
import { type Show, SHOWS, START, toShow } from "./shows";

const show = (id: number): Show => toShow({ id, title: `Show ${id}`, cover: `https://s4.anilist.co/${id}.jpg`, color: null, year: 2020, isSequel: false });
const have = (places: Record<number, number>) => Object.entries(places).map(([id, place]) => ({ anime: Number(id), show: `anime-${id}`, label: `Show ${id}`, place }));
const ask = (places: Record<number, number>): Asked[] => Object.entries(places).map(([id, place]) => ({ place, ids: [Number(id)] }));

describe("what someone ranked", () => {
  it("has a row for every part of a franchise, and one stands for it", () => {
    const saga: Show = { ...show(1), label: "The Saga", isFranchise: true, includes: [1, 2, 3] };
    const ranked = rankedOf([saga], { ...EMPTY, four: ["anime-1"] });
    expect(ranked.map(({ anime, isMain, place }) => [anime, isMain, place])).toEqual([[1, true, 0], [2, false, 0], [3, false, 0]]);
    expect(toAsked(ranked)).toEqual([{ place: 0, ids: [1, 2, 3] }]);
  });

  it("keeps a season's own grade when its franchise is on Mt. Rushmore", () => {
    const saga: Show = { ...show(1), isFranchise: true, includes: [1, 2] };
    const ranked = rankedOf([saga, show(2)], { ...EMPTY, four: ["anime-1"], grades: { "anime-2": "C" } });
    expect(ranked.find(({ anime }) => anime === 2)).toMatchObject({ show: "anime-2", place: 11 });
  });

  it("leaves out shows without a grade", () => expect(rankedOf([show(1)], EMPTY)).toEqual([]));

  it("knows every show on the owner's list by a catalog id", () =>
    expect(new Set(rankedOf(SHOWS, START).filter(({ isMain }) => isMain).map((one) => one.show)).size).toBeGreaterThan(80));
});

describe("comparing two people", () => {
  it("puts the same Mt. Rushmore above the same grades", () => {
    const four = compare(ask({ 1: 0, 2: 0 }), have({ 1: 0, 2: 0 }));
    const grades = compare(ask({ 1: 4, 2: 4, 3: 7, 4: 7 }), have({ 1: 4, 2: 5, 3: 7, 4: 7 }));
    expect(four?.why).toBe("You both have Show 1 and Show 2 on Mt. Rushmore");
    expect(grades?.why).toBe("You agree on 4 of the 4 shows you’ve both graded");
    expect(four?.score).toBeGreaterThan(grades?.score ?? 0);
  });

  it("says when one loves what the other has on Mt. Rushmore", () => {
    expect(compare(ask({ 1: 3 }), have({ 1: 0 }))?.why).toBe("Show 1 is on their Mt. Rushmore, and you gave it S−");
    expect(compare(ask({ 1: 0 }), have({ 1: 2 }))?.why).toBe("Show 1 is on your Mt. Rushmore, and they gave it S");
  });

  it("counts a franchise once, however many parts match", () => {
    const one = compare([{ place: 0, ids: [1, 2, 3] }], have({ 1: 0 }));
    const parts = have({ 1: 0, 2: 0, 3: 0 }).map((row) => ({ ...row, show: "saga", label: "The Saga" }));
    expect(compare([{ place: 0, ids: [1, 2, 3] }], parts)?.score).toBe(one?.score);
    expect(compare(ask({ 1: 0, 2: 0, 3: 0 }), parts)?.score).toBe(one?.score);
  });

  it("finds nobody in people who disagree or have nothing in common", () => {
    expect(compare(ask({ 1: 1, 2: 1 }), have({ 1: 16, 2: 16 }))).toBeNull();
    expect(compare(ask({ 1: 0 }), have({ 2: 0 }))).toBeNull();
    expect(compare(ask({ 1: 7 }), have({ 1: 7 }))).toBeNull();
  });
});

it("only reads what the page would send", () => {
  expect(readAsked([{ place: 0, ids: [1, 2] }])).toEqual([{ place: 0, ids: [1, 2] }]);
  for (const wrong of [null, {}, [null], [{ place: 17, ids: [1] }], [{ place: 0, ids: ["1"] }], [{ place: 0, ids: [2 ** 40] }], [{ place: 0, ids: Array(5001).fill(1) }]]) {
    expect(readAsked(wrong)).toBeNull();
  }
});

it("reads catalog ids from an address, and drops the rest", () => {
  expect(toIds("20,1735,20")).toEqual([20, 1735]);
  expect(toIds("20;DROP,-1,x,99999999999")).toEqual([]);
  expect(toIds(["20"])).toEqual([]);
});
