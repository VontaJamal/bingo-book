import { describe, expect, it } from "vitest";
import type { Board } from "./board";
import type { Anime } from "./catalog";
import { fromRow, knowsManga, merge, NOTHING, type Saved, toRow, toSaved, whatChanged } from "./saved-data";

const anime = (id: number, more: object = {}): Anime =>
  ({ id, title: `Show ${id}`, cover: `https://s4.anilist.co/${id}.jpg`, color: null, year: 2000, isSequel: false, ...more });
const board = (grades: Board["grades"], four: string[] = []): Board => ({ four, grades, was: {} });
const saved = (parts: Partial<Saved>): Saved => ({ ...NOTHING, ...parts });
const ids = (list: Anime[]) => list.map(({ id }) => id);

describe("merge, on the first sign-in", () => {
  it("moves the browser's list into a new account", () => {
    const here = saved({ board: board({ "anime-1": "A" }, ["anime-2"]), seen: [anime(1), anime(2)], watch: [anime(3)] });
    expect(merge<Saved>(null, NOTHING, here)).toEqual(here);
  });

  it("adds the browser's list to an account that has one, and the account's grade wins", () => {
    const account = saved({ board: board({ "anime-1": "S" }), seen: [anime(1)], watch: [anime(5)] });
    const here = saved({ board: board({ "anime-1": "F", "anime-2": "B" }, ["anime-3"]), seen: [anime(1), anime(2), anime(3)], watch: [anime(4)] });
    const both = merge<Saved>(null, account, here);
    expect(both.board).toEqual(board({ "anime-1": "S", "anime-2": "B" }, ["anime-3"]));
    expect(ids(both.seen).sort()).toEqual([1, 2, 3]);
    expect(ids(both.watch).sort()).toEqual([4, 5]);
  });
});

describe("merge, on two devices", () => {
  const base = saved({ board: board({ a: "A", b: "B" }), watch: [anime(1), anime(2)] });

  it("keeps what each one changed", () => {
    const phone = saved({ board: board({ a: "A+", b: "B" }), watch: [anime(1), anime(2), anime(3)] });
    const laptop = saved({ board: board({ a: "A", b: "C" }), watch: [anime(2)] });
    const both = merge(base, phone, laptop);
    expect(both.board?.grades).toEqual({ a: "A+", b: "C" });
    expect(ids(both.watch)).toEqual([2, 3]);
  });

  it("keeps the episode from one and the new show from the other", () => {
    const phone = saved({ ...base, watch: [anime(1, { episode: 5 }), anime(2)] });
    const laptop = saved({ ...base, watch: [anime(1), anime(2), anime(3)] });
    expect(merge(base, phone, laptop).watch).toEqual([anime(1, { episode: 5 }), anime(2), anime(3)]);
  });

  it("keeps a show out that one of them took out, and Mt. Rushmore empty", () => {
    const four = saved({ board: board({ a: "A", b: "B" }, ["c"]) });
    const phone = saved({ board: { ...board({ b: "B", c: "S" }), out: { a: true } } });
    const laptop = saved({ board: board({ a: "A", b: "B+" }, ["c"]) });
    expect(merge(four, phone, laptop).board).toMatchObject({ four: [], grades: { b: "B+", c: "S" }, out: { a: true } });
  });

  it("keeps a change when the other one removed it", () => {
    const phone = saved({ ...base, watch: [anime(1, { episode: 4 }), anime(2)] });
    expect(merge(base, phone, saved({ ...base, watch: [anime(2)] })).watch).toHaveLength(2);
  });
});

describe("toSaved", () => {
  it("keeps fields it doesn't know", () => {
    const one = saved({ watch: [anime(1, { episode: 4 })] });
    expect(toSaved(JSON.parse(JSON.stringify(one)))).toEqual(one);
  });

  const cover = { id: 1, title: "Show 1", large: "https://s4.anilist.co/1.jpg", extraLarge: "https://s4.anilist.co/1.jpg", color: null };
  const franchise = (more: object) =>
    saved({ board: { ...board({}, ["anime-1"]), whole: { "anime-1": { label: "Show", ids: [1, 2], cover, ...more } } } });

  it("keeps what a show on Mt. Rushmore stands for", () => {
    expect(toSaved(franchise({}))).toEqual(franchise({}));
    expect(toSaved(franchise({ cover: null }))).toEqual(franchise({ cover: null }));
  });

  it("keeps what was taken out of the rankings", () => {
    const one = saved({ board: { ...board({ a: "A" }), out: { b: true } } });
    expect(toSaved(JSON.parse(JSON.stringify(one)))).toEqual(one);
  });

  it("reads F+ and F- from before as F", () => {
    const old = { board: { four: [], grades: { a: "F+", b: "A" }, was: { b: "F-" } }, seen: [], watch: [] };
    const today = saved({ board: { four: [], grades: { a: "F", b: "A" }, was: { b: "F" } } });
    expect(toSaved(old)).toEqual(today);
    expect(whatChanged(fromRow(old), today)).toEqual([]);
  });

  it("takes a copy from before anything could be hidden", () => {
    expect(toSaved({ board: null, seen: [], watch: [] })).toEqual(NOTHING);
  });

  it.each([
    ["nothing", null],
    ["a hidden show with a cover from somewhere else", saved({ hidden: [anime(1, { cover: "https://example.com/1.jpg" })] })],
    ["a missing part", { board: null, seen: [] }],
    ["a grade that isn't on the scale", saved({ board: board({ a: "Z" as "A" }) })],
    ["five on Mt. Rushmore", saved({ board: board({}, ["a", "b", "c", "d", "e"]) })],
    ["something else in what was taken out", saved({ board: { ...board({}), out: { a: "yes" as unknown as true } } })],
    ["a cover that isn't a web address", saved({ seen: [anime(1, { cover: "javascript:alert(1)" })] })],
    ["a cover from somewhere else", saved({ watch: [anime(1, { cover: "https://s4.anilist.co.example.com/1.jpg" })] })],
    ["an episode that isn't a number", saved({ watch: [anime(1, { episode: "4" })] })],
    ["an episode before the first", saved({ watch: [anime(1, { episode: -1 })] })],
    ["a franchise without its anime", franchise({ ids: "1, 2" })],
    ["a franchise cover that isn't a web address", franchise({ cover: { ...cover, large: "javascript:alert(1)" } })],
  ])("refuses %s", (_, value) => expect(toSaved(value)).toBeNull());
});

describe("toRow", () => {
  it.each([
    ["with a board", saved({ board: { ...board({ a: "A" }), out: { b: true } }, hidden: [anime(1)] })],
    ["with nothing hidden", saved({ board: board({ a: "A" }), seen: [anime(2)] })],
    ["with manga", saved({ board: board({}), manga: { into: "manga", four: ["manga-1"], grades: {}, was: {}, seen: [anime(1)] } })],
    ["with nothing at all", NOTHING],
  ])("gives back the same %s", (_, one) => expect(fromRow(toRow(one))).toEqual(one));

  it("keeps what's hidden for someone without a board, in one that every version can read", () => {
    const row = toRow(saved({ hidden: [anime(1)] }));
    expect(fromRow(row).hidden).toEqual([anime(1)]);
    expect(row.board).toMatchObject({ four: [], grades: {}, was: {} });
  });
});

describe("whatChanged", () => {
  it("tells starting a show from wanting to watch it, and one more episode isn't news", () => {
    const before = saved({ watch: [anime(1), anime(2, { episode: 3 })] });
    const after = saved({ watch: [anime(1, { episode: 0 }), anime(2, { episode: 4 }), anime(3), anime(4, { episode: 0 })] });
    expect(whatChanged(before, after)).toEqual([
      { kind: "watch", show: "anime-3" },
      { kind: "started", show: "anime-1" },
      { kind: "started", show: "anime-4" },
    ]);
  });

  it("lists what's new, and leaves out what was taken away", () => {
    const before = saved({ board: board({ a: "A", b: "B" }, ["c"]), seen: [anime(1)], watch: [anime(2)] });
    const after = saved({ board: board({ a: "A+", c: "S" }, ["b"]), seen: [anime(1), anime(3)] });
    expect(whatChanged(before, after)).toEqual([
      { kind: "seen", show: "anime-3" },
      { kind: "graded", show: "a", grade: "A+" },
      { kind: "rushmore", show: "b" },
    ]);
  });
});

describe("the all-time favorite", () => {
  const whole = { label: "The Saga", ids: [1, 2], cover: null };
  const withFavorite = (favorite?: Board["favorite"]) => saved({ board: { ...board({ "anime-1": "S", "anime-2": "S" }), ...(favorite && { favorite }) } });

  it("is never half of one device's and half of the other's", () => {
    const both = merge(withFavorite(), withFavorite({ name: "anime-2" }), withFavorite({ name: "anime-1", whole, why: "It has everything." }));
    expect(both.board?.favorite).toEqual({ name: "anime-2" });
  });

  it("follows the device that changed it", () => {
    const before = withFavorite({ name: "anime-1", why: "Old" });
    const after = withFavorite({ name: "anime-1" });
    expect(merge(before, before, after).board?.favorite).toEqual({ name: "anime-1" });
    expect(merge(before, after, before).board?.favorite).toEqual({ name: "anime-1" });
    expect(merge(before, withFavorite(), before).board?.favorite).toBeUndefined();
  });

  it("is saved as it is, and refused when it's too long or not one", () => {
    const fine = withFavorite({ name: "anime-1", whole, why: "One\nTwo\nThree" });
    expect(toSaved(fine)).toEqual(fine);
    for (const favorite of [{ name: "anime-1", why: "x".repeat(201) }, { name: "anime-1", why: "1\n2\n3\n4" }, { name: 1 }, { name: "anime-1", whole: {} }, null, "anime-1"]) {
      expect(toSaved({ ...fine, board: { ...fine.board, favorite } })).toBeNull();
    }
  });

  it("is news once, not every time the reason changes", () => {
    const one = withFavorite({ name: "anime-1" });
    expect(whatChanged(withFavorite(), one)).toEqual([{ kind: "favorite", show: "anime-1" }]);
    expect(whatChanged(one, withFavorite({ name: "anime-1", why: "Because" }))).toEqual([]);
  });
});

describe("the music", () => {
  const withMusic = (music?: unknown) => ({ ...NOTHING, board: { ...board({}), ...(music !== undefined && { music }) } }) as Saved;
  const one = "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT";
  const other = "https://music.apple.com/us/song/1559523359";

  it("is saved, and refused when a browser sends any other address", () => {
    expect(toSaved(withMusic(one))).toEqual(withMusic(one));
    for (const music of ["https://evil.example", `${one}?si=1`, "javascript:alert(1)", null, 1]) expect(toSaved(withMusic(music))).toBeNull();
  });

  it("follows the device that changed it", () => {
    expect(merge(withMusic(one), withMusic(one), withMusic(other)).board?.music).toBe(other);
    expect(merge(withMusic(one), withMusic(), withMusic(one)).board?.music).toBeUndefined();
  });
});

describe("manga", () => {
  const shelf = (more: object = {}) => ({ four: ["manga-1"], grades: { "manga-2": "A" }, was: {}, seen: [anime(1), anime(2)], ...more });
  const withManga = (manga: unknown) => ({ ...NOTHING, manga }) as Saved;

  it("is saved as it is, and refused when it's not a shelf", () => {
    expect(toSaved(withManga(shelf({ into: "both" })))).toEqual(withManga(shelf({ into: "both" })));
    for (const more of [{ into: "novels" }, { four: ["1", "2", "3", "4", "5"] }, { grades: { a: "Z" } }, { list: [anime(1, { episode: -1 })] }, { ever: ["1", "2", "3", "4", "5"] }, { ever: "manga-1" }, { asOf: { "manga-1": -1 } }, { seen: [anime(1, { cover: "https://example.com/1.jpg" })] }]) {
      expect(toSaved(withManga(shelf(more)))).toBeNull();
    }
  });

  it("keeps four favorites ever, and the last device that changed them wins", () => {
    const one = withManga(shelf({ ever: ["Naruto", "manga-1"] }));
    expect(toSaved(one)).toEqual(one);
    expect(merge(one, one, withManga(shelf({ ever: ["manga-1"] }))).manga?.ever).toEqual(["manga-1"]);
    expect(merge(one, one, withManga(shelf())).manga?.ever).toBeUndefined();
  });

  it("keeps the reading list, and the chapter", () => {
    const one = withManga(shelf({ list: [anime(3, { episode: 12, total: 108 }), anime(4)] }));
    expect(fromRow(toRow(toSaved(JSON.parse(JSON.stringify(one)))!)).manga).toEqual(one.manga);
  });

  it("tells a page that doesn't know about it from one that emptied it", () => {
    expect(knowsManga({ board: null, seen: [], watch: [] })).toBe(false);
    expect(knowsManga(NOTHING)).toBe(true);
  });

  it("keeps what two devices added, and isn't in what they did lately", () => {
    const phone = withManga(shelf({ grades: { "manga-2": "A", "manga-3": "B" } }));
    const laptop = withManga(shelf({ into: "both" }));
    expect(merge(withManga(shelf()), phone, laptop).manga).toMatchObject({ into: "both", grades: { "manga-2": "A", "manga-3": "B" } });
    expect(whatChanged(NOTHING, phone)).toEqual([]);
  });
});

describe("the color", () => {
  const withAccent = (accent?: unknown) => ({ ...NOTHING, board: { ...board({}), ...(accent !== undefined && { accent }) } }) as Saved;

  it("is saved only when it's a color", () => {
    expect(toSaved(withAccent("#1f62f0"))).toEqual(withAccent("#1f62f0"));
    for (const accent of ["blue", "#1F62F0", "#1f62f0;}", null, 1]) expect(toSaved(withAccent(accent))).toBeNull();
  });

  it("follows the device that changed it last", () => {
    expect(merge(withAccent("#1f62f0"), withAccent("#1f62f0"), withAccent("#14b8b0")).board?.accent).toBe("#14b8b0");
    expect(merge(withAccent("#1f62f0"), withAccent(), withAccent("#1f62f0")).board?.accent).toBeUndefined();
  });
});
