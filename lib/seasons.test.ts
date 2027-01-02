import { describe, expect, it } from "vitest";
import type { Listed } from "./watching";
import { countThrough, findEpisode, firstAfter, numberSeasons, oneEach, outIn, readShow, type SavedSeason, sayPart, seasonIn, spotIn, sumEpisodes } from "./seasons";

const season = (id: number, title: string, episodes: number | null, starts: number | null, number: number, part = 0): SavedSeason => [id, title, `medium/${id}.jpg`, null, episodes, starts, number, part];
const kuroko = readShow([season(1, "Kuroko's Basketball", 25, 20120408, 1), season(2, "Kuroko's Basketball 2", 25, 20131006, 2), season(3, "Kuroko's Basketball 3", 25, 20150110, 3)], 20261228);
const growing = readShow([season(1, "Show", 12, 20240101, 1), season(2, "Show Season 2", null, 20261001, 2), season(3, "Show Season 3", null, null, 3)], 20261228);
const at = (spot: ReturnType<typeof findEpisode>) => spot && [spot.season.id, spot.episode];

it.each([
  ["Black Clover Season 2", 2], ["HAIKYU!! 2nd Season", 2], ["Overlord II", 2], ["Kuroko's Basketball 3", 3], ["Attack on Titan Season 3 Part 2", 3],
  ["SPY×FAMILY Part 2", null], ["Mob Psycho 100", null], ["Attack on Titan Final Season Part 2", null], ["Kuroko's Basketball", null],
])("%s is season %s", (title, number) => expect(seasonIn(title)).toBe(number));

it("numbers seasons by their titles, and splits the ones with parts", () => {
  const all = [[1, "A"], [1, "A Part 2"], [2, "A Season 2"], [1, "A Season 3: The Game"], [4, "A Final Season"], [4, "A Final Season Part 2"]] as const;
  expect(numberSeasons(all.map(([tmdb, title]) => ({ tmdb, titles: [title] }))).map(({ season, part }) => `${season}.${part}`)).toEqual(["1.1", "1.2", "2.0", "3.0", "4.1", "4.2"]);
});

it("leaves a number in the show's own name alone", () => {
  expect(numberSeasons([{ tmdb: 1, titles: ["Lupin the 3rd", "Lupin III"] }, { tmdb: 2, titles: ["Lupin the 3rd Part 2"] }]).map(({ season }) => season)).toEqual([1, 2]);
});

it("says what a season is called besides its number", () => {
  const name = (...titles: string[]) => readShow(titles.map((title, i) => season(i, title, 12, 20200101 + i, i + 1)), 20261228).seasons.map(({ subtitle }) => subtitle);
  expect(name("Bleach", "BLEACH: Thousand-Year Blood War", "BLEACH: Thousand-Year Blood War - The Separation")).toEqual([null, "Thousand-Year Blood War", "Thousand-Year Blood War - The Separation"]);
  expect(name("Attack on Titan", "Attack on Titan Season 3 Part 2", "Attack on Titan Final Season")).toEqual([null, null, null]);
  expect(name("Bakemonogatari", "Nisemonogatari")).toEqual([null, "Nisemonogatari"]);
});

it("doesn't count past a season that isn't on the list", () => {
  const show = readShow([season(1, "A", 12, 20200101, 1), season(3, "A Season 3", 12, 20220101, 3)], 20261228);
  expect(firstAfter(show, 1)).toBeNull();
  expect(countThrough(show, 3, 1)).toBeNull();
  expect(findEpisode(readShow([season(6, "B", 192, 20021121, 6), season(7, "B 7", 100, 20060101, 7)], 20261228), 5)).toBeNull();
});

describe("findEpisode", () => {
  it.each([[1, [1, 1]], [25, [1, 25]], [26, [2, 1]], [51, [3, 1]], [75, [3, 25]], [99, [3, 25]]])("%s of Kuroko's Basketball", (episode, spot) => expect(at(findEpisode(kuroko, episode))).toEqual(spot));
  it("goes on in a season nobody knows the length of, and not into one that isn't out", () => {
    expect(at(findEpisode(growing, 40))).toEqual([2, 28]);
    expect(at(firstAfter(growing, 1))).toEqual([2, 1]);
    expect(firstAfter(growing, 2)).toBeNull();
  });
});

it("counts through every season", () => {
  expect(countThrough(kuroko, 2, 1)).toBe(26);
  expect(countThrough(kuroko, 1, 4)).toBe(4);
  expect(countThrough(growing, 3, 1)).toBeNull();
});

it("keeps the name and says which season is which", () => {
  expect(kuroko.name).toBe("Kuroko's Basketball");
  expect(kuroko.seasons.map(({ label }) => label)).toEqual(["Season 1", "Season 2", "Season 3"]);
  expect(growing.seasons[2]).toMatchObject({ year: null, starts: 99991231 });
});

it("has a show once, at the season they're on", () => {
  const listed = (id: number, episode?: number): Listed => ({ id, title: "", cover: "", color: null, year: null, isSequel: false, ...(episode !== undefined && { episode }) });
  const showOf = (id: number) => (id < 4 ? kuroko : undefined);
  expect(oneEach([listed(1), listed(9), listed(2)], showOf, "latest").map(({ id }) => id)).toEqual([2, 9]);
  expect(oneEach([listed(3), listed(2)], showOf, "earliest").map(({ id }) => id)).toEqual([2]);
  expect(at(spotIn(kuroko, [listed(1, 25), listed(2, 3), listed(3)]))).toEqual([2, 3]);
  expect(spotIn(kuroko, [listed(3)])).toBeNull();
});

it("says which season a club is watching", () => {
  expect(sayPart(kuroko, 1, false)).toBe("Kuroko's Basketball, Season 1");
  expect(sayPart(kuroko, 2, false)).toBe("Kuroko's Basketball, Season 2");
  expect(sayPart(kuroko, 1, true)).toBe("Kuroko's Basketball, every season");
  const bleach = readShow([season(1, "BLEACH", 366, 20041005, 1), season(2, "BLEACH: Thousand-Year Blood War", 13, 20221011, 2)], 20261228);
  expect(sayPart(bleach, 2, false)).toBe("BLEACH, Season 2: Thousand-Year Blood War");
  const other = readShow([season(1, "Show the Series: Red", 12, 20240101, 1), season(2, "Show: Black", 12, 20250101, 2)], 20261228);
  expect(sayPart(other, 2, false)).toBe("Show: Black");
});

it("only adds up episodes when it knows them all, without seasons that aren't out", () => {
  expect(sumEpisodes(outIn(kuroko))).toBe(75);
  expect(outIn(growing).map(({ id }) => id)).toEqual([1, 2]);
  expect(sumEpisodes(outIn(growing))).toBeNull();
});
