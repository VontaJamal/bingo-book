import { describe, expect, it } from "vitest";
import { type Fans, type Match, rank, tasteOf, toMore, toSuggestions, WEIGHT } from "./suggestions";

const about = (traits: Record<string, number> = {}, popularity = 100_000) => ({ popularity, traits: new Map(Object.entries(traits)) });
const match = (id: number, votes: number, title = `${id}a show`, traits?: Record<string, number>, popularity?: number): Match => ({
  anime: { id, title, isSequel: false, cover: "", color: null, year: null },
  votes,
  ...about(traits, popularity),
});
const fans = (matches: Match[], traits?: Record<string, number>): Fans => ({ ...about(traits), matches });
/** Four that are only in this row, so it's worth having. */
const own = (from: number) => [match(from, 9), match(from + 1, 8), match(from + 2, 7), match(from + 3, 6)];
const none = () => false;

/** The rows for these favorites. Everything has the same weight, unless it says so. */
const rowsOf = (favorites: number[], found: Map<number, Fans>, isKnown: Parameters<typeof toSuggestions>[2] = none, weights: Record<number, number> = {}) => {
  const all = new Map([...found.keys()].map((id) => [id, weights[id] ?? 1]));
  return toSuggestions(favorites, rank(all, found, tasteOf(all, found)), isKnown).map(({ id, anime }) => [id, anime.map((one) => one.id)]);
};

describe("toSuggestions", () => {
  it("puts the strongest match first", () => {
    const found = new Map([[1, fans([match(10, 3), match(11, 90), match(12, 1), match(13, 40)])]]);
    expect(rowsOf([1], found)).toEqual([[1, [11, 13, 10, 12]]]);
  });

  it("puts what's to their taste before what got more votes", () => {
    const shonen = { Shounen: 0.9, Action: 1 };
    const found = new Map([[1, fans([match(10, 40, "Quiet", { Iyashikei: 0.9 }), match(11, 20, "Loud", shonen), match(12, 9, "Louder", shonen), match(13, 5, "Loudest", shonen)], shonen)]]);
    expect(rowsOf([1], found)).toEqual([[1, [11, 12, 13, 10]]]);
  });

  it("puts what goes with more of their shows first, and what goes with a low grade later or nowhere", () => {
    const found = new Map([
      [1, fans([match(10, 20), match(11, 19), match(12, 18), match(13, 17), match(14, 16)])],
      [2, fans([match(13, 17)])],
      [3, fans([match(10, 15), match(14, 90)])],
    ]);
    expect(rowsOf([1], found, none, { 3: WEIGHT.D })).toEqual([[1, [13, 11, 12, 10]]]);
  });

  it("counts votes for less on what everyone has seen, but doesn't put what nobody knows first", () => {
    const found = new Map([[1, fans([match(10, 50, "Huge", {}, 900_000), match(11, 40, "Smaller", {}, 90_000), match(12, 30, "Known", {}, 60_000), match(13, 2, "Unheard of", {}, 50)])]]);
    expect(rowsOf([1], found)).toEqual([[1, [11, 12, 10, 13]]]);
  });

  it("leaves out what they know and what more people disagree with", () => {
    const found = new Map([[1, fans([...own(10), match(20, 50), match(21, 0), match(22, -4)])]]);
    expect(rowsOf([1], found, ({ id }) => id === 20)).toEqual([[1, [10, 11, 12, 13]]]);
  });

  it("shows an anime once, in the row where it's the strongest match", () => {
    const found = new Map([[1, fans([...own(10), match(50, 4)])], [2, fans([...own(20), match(50, 40)])]]);
    expect(rowsOf([1, 2], found)).toEqual([[1, [10, 11, 12, 13]], [2, [50, 20, 21, 22, 23]]]);
  });

  it("has a first row for what has more to do with the rest of what they graded", () => {
    const found = new Map([[1, fans([...own(10), match(30, 1), match(31, 5)])], [2, fans(own(30))]]);
    expect(rowsOf([1], found)).toEqual([[1, [31, 10, 11, 12, 13]]]);
    found.set(3, fans(own(40)));
    expect(rowsOf([1], found)).toEqual([[null, [30, 40, 41, 32, 42, 33, 43]], [1, [31, 10, 11, 12, 13]]]);
  });

  it("keeps the strongest of a show and its other versions, and no later seasons", () => {
    const found = new Map([[1, fans([...own(10), match(50, 34, "Sand Land: The Series"), match(51, 7, "Sand Land"), match(52, 60, "Dr. Stone Season 2")])]]);
    expect(rowsOf([1], found)).toEqual([[1, [50, 10, 11, 12, 13]]]);
  });

  it("takes a longer title for more of the same, except after a single word", () => {
    const titles = ["Demon Slayer: Kimetsu no Yaiba", "Demon Slayer: Kimetsu no Yaiba Swordsmith Village Arc", "JUJUTSU KAISEN 0", "JUJUTSU KAISEN", "Monster", "Monster Musume"];
    const found = new Map([[1, fans(titles.map((title, i) => match(i + 10, 9 - i, title)))]]);
    expect(rowsOf([1], found)).toEqual([[1, [10, 12, 14, 15]]]);
  });

  it("gives the row of a favorite with too little to the next one", () => {
    const found = new Map([[1, fans([match(60, 99), match(61, 5)])], ...[2, 3, 4, 5].map((id) => [id, fans(own(id * 10))] as const), [6, fans(own(70))]]);
    expect(rowsOf([1, 2, 3, 4, 5, 6], found)).toEqual([
      [null, [60, 70, 71, 72, 73, 61]], [2, [20, 21, 22, 23]], [3, [30, 31, 32, 33]], [4, [40, 41, 42, 43]], [5, [50, 51, 52, 53]],
    ]);
  });

  it("has no rows without an answer", () => {
    expect(rowsOf([1, 2], new Map())).toEqual([]);
  });
});

describe("tasteOf", () => {
  it("learns from high and low grades", () => {
    const found = new Map([[1, fans([match(10, 1), match(11, 1)], { Shounen: 1 })], [2, fans([], { Romance: 1 })]]);
    const taste = tasteOf(new Map([[1, WEIGHT.S], [2, WEIGHT.D]]), found);
    const [shonen, unknown, romance] = [taste(about({ Shounen: 0.8 })), taste(about()), taste(about({ Romance: 0.8 }))];
    expect(shonen).toBeGreaterThan(unknown);
    expect(unknown).toBeGreaterThan(0);
    expect(romance).toBe(unknown);
  });

  it("goes by who an anime is made for more than by what's in it", () => {
    const found = new Map([[1, fans([match(10, 1), match(11, 1)], { Shounen: 0.9, Swordplay: 0.9 })]]);
    const taste = tasteOf(new Map([[1, WEIGHT.S]]), found);
    expect(taste(about({ Shounen: 0.9, Cooking: 0.9 }))).toBeGreaterThan(taste(about({ Seinen: 0.9, Swordplay: 0.9 })));
  });
});

describe("toMore", () => {
  const more = (matches: Match[][], shown: Match[] = [], isKnown = (_: { id: number }) => false) =>
    toMore(new Map(matches.map((one, i) => [i, fans(one)])), shown.map(({ anime }) => anime), isKnown, () => 1).map(({ id }) => id);

  it("adds up the votes of everything it goes with", () => {
    expect(more([[match(1, 50), match(2, 30)], [match(2, 30), match(3, 5)]])).toEqual([2, 1, 3]);
  });

  it("leaves out what's in the rows, in any version, and what they know", () => {
    const shown = [match(1, 0), match(9, 0, "Sand Land")];
    expect(more([[match(1, 9), match(2, 8), match(3, 7, "Sand Land: The Series"), match(4, 6), match(5, -1)]], shown, ({ id }) => id === 2)).toEqual([4]);
  });
});
