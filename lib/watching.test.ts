import { describe, expect, it } from "vitest";
import { bySoonest, guessComing, isComing, type Release, sayListed, sayNext, sayProgress, sayRelease, toEpisode } from "./watching";

const now = new Date(2026, 11, 21, 12);
const airing = (episode: number, day: number) => ({ total: 12, next: { episode, at: new Date(2026, 11, day, 12) }, coming: null });
const release = (year: number | null, month: number | null = null, day: number | null = null, season: Release["season"] = null): Release => ({ year, month, day, season });

describe("toEpisode", () => {
  it.each([[5, 12, 5], [13, 12, 12], [-1, 12, 0], [Number.NaN, 12, 0], [1100, null, 1100], [123_456, null, 9999]])(
    "%s of %s is %s", (typed, total, episode) => expect(toEpisode(typed, total)).toBe(episode),
  );
});

describe("sayListed", () => {
  it("only says added when it wasn't on the list", () => {
    expect(sayListed("watching", false)).toBe("Added to your watch list");
    expect(sayListed("wanted", false)).toBe("Added to your watch list");
    expect(sayListed("watching", true)).toBe("Moved to Watching");
  });
});

describe("isComing", () => {
  const anime = { id: 1, title: "", cover: "", color: null, isSequel: false };
  it("goes by the day it starts", () => {
    expect(isComing({ ...anime, year: 2027, starts: 20270403 }, now)).toBe(true);
    expect(isComing({ ...anime, year: 2027, starts: 20270403 }, new Date(2027, 3, 2))).toBe(true);
    expect(isComing({ ...anime, year: 2027, starts: 20270403 }, new Date(2027, 3, 3))).toBe(false);
  });
  it("goes by the year when that's all there is", () => {
    expect(isComing({ ...anime, year: 2026 }, now)).toBe(false);
    expect(isComing({ ...anime, year: 2027 }, now)).toBe(true);
    expect(isComing({ ...anime, year: null }, now)).toBe(false);
    expect(isComing({ ...anime, year: null, starts: 99991231 }, now)).toBe(true);
  });
});

describe("sayProgress", () => {
  it("says which episode they're on", () => {
    expect(sayProgress(7, airing(8, 24))).toBe("7 of 12");
    expect(sayProgress(0, airing(8, 24))).toBe("Not started yet");
    expect(sayProgress(1122, { total: null, next: null, coming: null })).toBe("Episode 1122");
    expect(sayProgress(3, undefined)).toBe("Episode 3");
  });
  it("has nothing to say about a movie", () => {
    expect(sayProgress(0, { total: 1, next: null, coming: null })).toBeUndefined();
  });
});

describe("sayNext", () => {
  it("says what there is to watch", () => {
    expect(sayNext(4, airing(8, 24), now)).toBe("3 more out, next Thursday");
    expect(sayNext(7, airing(8, 24), now)).toBe("Caught up, next Thursday");
    expect(sayNext(7, airing(8, 31), now)).toBe("Caught up, next Dec 31");
    expect(sayNext(0, airing(1, 24), now)).toBe("Starts Thursday");
    expect(sayNext(3, { total: 12, next: null, coming: null }, now)).toBeNull();
  });
});

describe("sayRelease", () => {
  it.each([
    [release(2027, 4), "April 2027"],
    [release(2027, 4, 4), "April 4, 2027"],
    [release(2027), "2027"],
    [release(2027, null, null, { name: "SPRING", year: 2027 }), "Spring 2027"],
    [release(2027, 4, null, { name: "SPRING", year: 2027 }), "April 2027"],
    [release(2027, 12), "December 2027"],
    [release(2026, 12), "December 2026"],
    [release(2028, 1, 9), "January 9, 2028"],
    [release(null), "No date yet"],
    [release(2026, 11), "No date yet"],
    [release(2026, 12, 20), "No date yet"],
    [release(2026), "2026"],
  ])("%o is %s", (when, said) => expect(sayRelease(when, now)).toBe(said));
});

it("puts the soonest first, and anything without a date last", () => {
  const all = [release(null), release(2028), release(2027), release(2027, 4), release(2027, 4, 4), release(null)];
  expect(all.sort(bySoonest)).toEqual([release(2027, 4, 4), release(2027, 4), release(2027), release(2028), release(null), release(null)]);
});

it("guesses that a later year, or none, isn't out", () => {
  const anime = (year: number | null) => ({ id: 1, title: "", cover: "", color: null, isSequel: false, year });
  expect(guessComing(anime(2027), now)).toEqual(release(2027));
  expect(guessComing(anime(null), now)).toEqual(release(null));
  expect(guessComing(anime(2026), now)).toBeNull();
});
