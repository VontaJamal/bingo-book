import { describe, expect, it } from "vitest";
import { isDone, sayNext, toEpisode } from "./watching";

const now = new Date(2026, 11, 21, 12);
const airing = (episode: number, day: number) => ({ total: 12, next: { episode, at: new Date(2026, 11, day, 12) } });

describe("toEpisode", () => {
  it.each([[5, 12, 5], [13, 12, 12], [-1, 12, 0], [Number.NaN, 12, 0], [1100, null, 1100], [123_456, null, 9999]])(
    "%s of %s is %s", (typed, total, episode) => expect(toEpisode(typed, total)).toBe(episode),
  );
});

describe("isDone", () => {
  it("needs every episode", () => {
    expect(isDone(11, { total: 12, next: null })).toBe(false);
    expect(isDone(12, { total: 12, next: null })).toBe(true);
  });
  it("isn't, while more are coming or nobody knows how many there are", () => {
    expect(isDone(12, airing(12, 24))).toBe(false);
    expect(isDone(500, { total: null, next: null })).toBe(false);
  });
});

describe("sayNext", () => {
  it("says what there is to watch", () => {
    expect(sayNext(4, airing(8, 24), now)).toBe("3 more out, next Thursday");
    expect(sayNext(7, airing(8, 24), now)).toBe("Caught up, next Thursday");
    expect(sayNext(7, airing(8, 31), now)).toBe("Caught up, next Dec 31");
    expect(sayNext(0, airing(1, 24), now)).toBe("Starts Thursday");
    expect(sayNext(3, { total: 12, next: null }, now)).toBeNull();
  });
});
