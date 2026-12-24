import { describe, expect, it } from "vitest";
import type { Anime } from "./catalog";
import { type Lists, moveTo, putBack, statusOf } from "./status";

const anime = (id: number): Anime => ({ id, title: `Show ${id}`, cover: "", color: null, year: 2000, isSequel: false });
const lists: Lists = { seen: [anime(1), anime(2)], watch: [anime(3), { ...anime(4), episode: 7 }, anime(5)], hidden: [anime(6)] };
const ids = ({ seen, watch }: Lists) => [seen.map(({ id }) => id), watch.map(({ id }) => id)];

describe("statusOf", () => {
  it.each([[1, "seen"], [3, "wanted"], [4, "watching"], [6, "hidden"], [9, undefined]])("%s is %s", (id, status) => expect(statusOf(lists, id)).toBe(status));
});

describe("moveTo", () => {
  it("keeps an anime in one place only", () => {
    expect(ids(moveTo(lists, [anime(3)], "seen"))).toEqual([[1, 2, 3], [4, 5]]);
    expect(ids(moveTo(lists, [anime(1)], "wanted"))).toEqual([[2], [3, 4, 5, 1]]);
    expect(ids(moveTo(lists, [anime(1), anime(5)], null))).toEqual([[2], [3, 4]]);
  });
  it("starts a new one at the beginning and leaves a started one at its episode", () => {
    const { watch } = moveTo(lists, [anime(4), anime(9)], "watching");
    expect(watch.map(({ id, episode }) => [id, episode])).toEqual([[3, undefined], [5, undefined], [4, 7], [9, 0]]);
  });
  it("drops the episode with everything else", () => {
    const { seen } = moveTo(lists, [{ ...anime(4), episode: 7 } as Anime], "seen");
    expect(seen.at(-1)).toEqual(anime(4));
  });
});

describe("hiding", () => {
  it("takes a show off the other lists, and putting it on one brings it back", () => {
    const hidden = moveTo(lists, [anime(4)], "hidden");
    expect(ids(hidden)).toEqual([[1, 2], [3, 5]]);
    expect(hidden.hidden).toEqual([anime(6), anime(4)]);
    expect(moveTo(hidden, [anime(6)], "wanted").hidden).toEqual([anime(4)]);
    expect(putBack(hidden, lists, [4])).toEqual(lists);
  });
});

describe("putBack", () => {
  it("restores the place and the episode", () => expect(putBack(moveTo(lists, [anime(4)], "seen"), lists, [4])).toEqual(lists));
  it("leaves what changed since then", () => {
    const since = moveTo(moveTo(lists, [anime(4)], null), [anime(9)], "seen");
    expect(ids(putBack(since, lists, [4]))).toEqual([[1, 2, 9], [3, 4, 5]]);
  });
  it("takes away what wasn't anywhere", () => expect(putBack(moveTo(lists, [anime(9)], "wanted"), lists, [9])).toEqual(lists));
});
