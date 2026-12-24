import { describe, expect, it } from "vitest";
import { type Match, toMore, toSuggestions } from "./suggestions";

const match = (id: number, votes: number, title = `Show number ${id}a`): Match => ({
  anime: { id, title, isSequel: false, cover: "", color: null, year: null },
  votes,
});
/** Four that are only in this row, so it's worth having. */
const own = (from: number) => [match(from, 9), match(from + 1, 8), match(from + 2, 7), match(from + 3, 6)];
const none = () => false;
const ids = (rows: ReturnType<typeof toSuggestions>) => rows.map(({ id, anime }) => [id, anime.map((one) => one.id)]);

describe("toSuggestions", () => {
  it("puts the strongest match first", () => {
    const found = new Map([[1, [match(10, 3), match(11, 90), match(12, 1), match(13, 40)]]]);
    expect(ids(toSuggestions([1], found, none))).toEqual([[1, [11, 13, 10, 12]]]);
  });

  it("leaves out what they know and what more people disagree with", () => {
    const found = new Map([[1, [...own(10), match(20, 50), match(21, 0), match(22, -4)]]]);
    expect(ids(toSuggestions([1], found, ({ id }) => id === 20))).toEqual([[1, [10, 11, 12, 13]]]);
  });

  it("shows an anime once, in the row where it's the strongest match", () => {
    const found = new Map([[1, [...own(10), match(50, 4)]], [2, [...own(20), match(50, 40)]]]);
    expect(ids(toSuggestions([1, 2], found, none))).toEqual([[1, [10, 11, 12, 13]], [2, [50, 20, 21, 22, 23]]]);
  });

  it("keeps the strongest of a show and its other versions, and no later seasons", () => {
    const found = new Map([[1, [...own(10), match(50, 34, "Sand Land: The Series"), match(51, 7, "Sand Land"), match(52, 60, "Dr. Stone Season 2")]]]);
    expect(ids(toSuggestions([1], found, none))).toEqual([[1, [50, 10, 11, 12, 13]]]);
  });

  it("takes a longer title for more of the same, except after a single word", () => {
    const titles = ["Demon Slayer: Kimetsu no Yaiba", "Demon Slayer: Kimetsu no Yaiba Swordsmith Village Arc", "JUJUTSU KAISEN 0", "JUJUTSU KAISEN", "Monster", "Monster Musume"];
    const found = new Map([[1, titles.map((title, i) => match(i, 9 - i, title))]]);
    expect(ids(toSuggestions([1], found, none))).toEqual([[1, [0, 2, 4, 5]]]);
  });

  it("gives the row of a favorite with too little to the next one, along with what they share", () => {
    const found = new Map([[1, [match(60, 99), match(61, 5)]], ...[2, 3, 4, 5].map((id) => [id, own(id * 10)] as const), [6, own(70)]]);
    found.get(5)?.push(match(60, 2));
    expect(ids(toSuggestions([1, 2, 3, 4, 5, 6], found, none))).toEqual([
      [2, [20, 21, 22, 23]], [3, [30, 31, 32, 33]], [4, [40, 41, 42, 43]], [5, [50, 51, 52, 53, 60]],
    ]);
  });

  it("has no rows without an answer", () => {
    expect(toSuggestions([1, 2], new Map(), none)).toEqual([]);
  });
});

describe("toMore", () => {
  const more = (matches: Match[][], shown: Match[] = [], isKnown = (_: { id: number }) => false) =>
    toMore(new Map(matches.map((one, i) => [i, one])), shown.map(({ anime }) => anime), isKnown).map(({ id }) => id);

  it("adds up the votes of everything it goes with", () => {
    expect(more([[match(1, 50), match(2, 30)], [match(2, 30), match(3, 5)]])).toEqual([2, 1, 3]);
  });

  it("leaves out what's in the rows, in any version, and what they know", () => {
    const shown = [match(1, 0), match(9, 0, "Sand Land")];
    expect(more([[match(1, 9), match(2, 8), match(3, 7, "Sand Land: The Series"), match(4, 6), match(5, -1)]], shown, ({ id }) => id === 2)).toEqual([4]);
  });
});
