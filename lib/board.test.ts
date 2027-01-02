import { describe, expect, it } from "vitest";
import data from "../data/anime_list.json";
import { type Board, byRank, changesSince, EMPTY, joinList, move, restore, setAccent, setFavorite, setMusic, standFor, takeDown, takeOut, toBoard, toRows, toSlug, toWhy } from "./board";

const board: Board = {
  four: ["One", "Two", "Three", "Four"],
  grades: { Bleach: "S", Baki: "C" },
  was: {},
};

describe("move", () => {
  it("regrades a show", () => {
    const next = move(board, "Baki", { grade: "C-" });
    expect(next.grades).toEqual({ Bleach: "S", Baki: "C-" });
    expect(next.was).toEqual({ Baki: "C" });
    expect(move(next, "Baki", { grade: "C" })).toEqual(board);
  });

  it("changes nothing when a show lands where it was", () => {
    expect(move(board, "Baki", { grade: "C" })).toBe(board);
  });

  it("gives a first grade without a way back to one", () => {
    expect(move(board, "anime-20", { grade: "A" })).toMatchObject({ grades: { "anime-20": "A" }, was: {} });
  });

  it("puts a show on the mountain and sends the old one to S", () => {
    expect(move(board, "Bleach", { four: 1 })).toEqual({
      four: ["One", "Bleach", "Three", "Four"],
      grades: { Baki: "C", Two: "S" },
      was: {},
    });
  });

  it("swaps two of the four", () => {
    expect(move(board, "One", { four: 3 }).four).toEqual(["Four", "Two", "Three", "One"]);
  });

  it("changes nothing when it lands where it was", () => {
    expect(move(board, "One", { four: 0 })).toEqual(board);
  });

  it("fills an empty mountain one spot at a time", () => {
    const one = move({ ...EMPTY, grades: { "anime-1": "A" } }, "anime-1", { four: 3 });
    expect(one).toEqual({ ...EMPTY, four: ["anime-1"] });
    expect(move(one, "anime-1", { four: 2 })).toBe(one);
    expect(restore(EMPTY, one, ["anime-1", "anime-2"])).toEqual(one);
  });
});

describe("toRows", () => {
  it("keeps every graded show, with plus, plain and minus apart", () => {
    const rows = toRows(toBoard(data));
    expect(rows.flatMap((r) => r.names)).toHaveLength(data.total - 4);
    expect(rows.slice(3, 6).map((r) => [r.grade, r.names.length])).toEqual([["A+", 0], ["A", 19], ["A-", 2]]);
  });
});

describe("restore", () => {
  it("brings back what was saved", () => {
    const saved = move(move(board, "Baki", { grade: "A+" }), "Bleach", { four: 0 });
    expect(restore(board, JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  });

  it("keeps up with shows that were added or removed", () => {
    const saved = { four: board.four, grades: { Baki: "D", Gone: "A" } };
    expect(restore(board, saved)).toEqual({ four: board.four, grades: { Bleach: "S", Baki: "D" }, was: { Baki: "C" } });
  });

  it("keeps picked anime, graded or not", () => {
    const saved = { four: ["anime-1", "Two", "Three", "Four"], grades: { "anime-2": "A" } };
    const restored = restore(board, saved, ["anime-1", "anime-2", "anime-3"]);
    expect(restored.four).toEqual(saved.four);
    expect(restored.grades).toEqual({ One: "S", Bleach: "S", Baki: "C", "anime-2": "A" });
  });

  it("knows what a grade was before, even when it changed before that was kept", () => {
    expect(restore(board, { four: board.four, grades: { Baki: "D" } }).was).toEqual({ Baki: "C" });
    expect(restore(board, { four: board.four, grades: { Baki: "D" }, was: { Baki: "F" } }).was).toEqual({ Baki: "F" });
  });

  it("reads an F with a plus or minus as F", () => {
    const saved = { four: board.four, grades: { Baki: "F+", Bleach: "F" }, was: { Bleach: "F+" } };
    expect(restore(board, saved)).toEqual({ four: board.four, grades: { Baki: "F", Bleach: "F" }, was: { Baki: "C" } });
  });

  it.each([null, {}, { four: ["One"] }, { four: ["One", "One", "Two", "Three"] }, { four: ["One", "Two", "Three", "Gone"] }])(
    "ignores a broken save: %j",
    (saved) => expect(restore(board, saved)).toEqual(board),
  );
});

describe("toSlug", () => {
  it("gives every show its own address", () => {
    expect(toSlug("Naruto (franchise)")).toBe("naruto");
    expect(toSlug("Hell's Paradise")).toBe("hells-paradise");
    expect(new Set(data.anime.map((s) => toSlug(s.name))).size).toBe(data.total);
  });
});

it("ranks the four first, then every grade in order", () => {
  expect(byRank({ four: ["W", "X", "Y", "Z"], grades: { Late: "B", Second: "A+", First: "S" }, was: {} }))
    .toEqual(["W", "X", "Y", "Z", "First", "Second", "Late"]);
});

it("lists every change since the start, best first", () => {
  const now = move(move(board, "Baki", { grade: "A" }), "Bleach", { four: 0 });
  expect(changesSince(board, now)).toEqual([
    { name: "Bleach", from: "S", to: null },
    { name: "One", from: null, to: "S" },
    { name: "Baki", from: "C", to: "A" },
  ]);
  expect(changesSince(board, board)).toEqual([]);
});

describe("a franchise on Mt. Rushmore", () => {
  const whole = { label: "Bleach", ids: [269, 116674], cover: null };
  const up = move(board, "Bleach", { four: 1, as: whole });

  it("goes up as the whole franchise, and comes down as one show", () => {
    expect(up.whole).toEqual({ Bleach: whole });
    expect(move(up, "Two", { four: 1 })).toMatchObject({ four: board.four, grades: { Bleach: "S" } });
    expect(move(up, "Two", { four: 1 })).not.toHaveProperty("whole");
  });

  it("keeps that when the four trade places", () => {
    expect(move(up, "Bleach", { four: 3 }).whole).toEqual({ Bleach: whole });
  });

  it("can change to just the one anime, and only counts up there", () => {
    expect(move({ ...board, four: ["One"] }, "Bleach", { four: 1, as: whole }).whole).toEqual({ Bleach: whole });
    expect(standFor(up, "Bleach", null)).not.toHaveProperty("whole");
    expect(standFor(up, "Baki", whole).whole).toEqual({ Bleach: whole });
  });

  it("is still there after a save, unless it makes no sense", () => {
    const saved = JSON.parse(JSON.stringify(up));
    expect(restore(board, saved).whole).toEqual({ Bleach: whole });
    expect(restore(board, { ...saved, whole: { Bleach: "yes", Baki: whole } })).not.toHaveProperty("whole");
  });
});

describe("joinList", () => {
  it("keeps the list's four and takes the grades from the browser", () => {
    const here: Board = { four: ["anime-1", "anime-2"], grades: { Baki: "B", "anime-3": "A", One: "F" }, was: { Baki: "C" } };
    expect(joinList(board, here)).toEqual({ four: board.four, grades: { Bleach: "S", Baki: "B", "anime-3": "A" }, was: { Baki: "C" } });
    expect(joinList(board, null)).toBe(board);
  });
});

describe("taking a show down from Mt. Rushmore again", () => {
  const whole = { label: "Naruto", ids: [20, 1735], cover: null };
  const before: Board = { ...EMPTY, four: ["a"], grades: { b: "A" } };

  it("puts back the grade it had, and keeps what went up after it", () => {
    const up = move(move(before, "b", { four: 1, as: whole }), "c", { four: 2 });
    expect(takeDown(up, "b", "A")).toEqual({ ...before, four: ["a", "c"] });
  });
  it("leaves one without a grade without one", () => {
    expect(takeDown(move(before, "c", { four: 1 }), "c")).toEqual(before);
  });
  it("changes nothing for a show that isn't up there", () => {
    expect(takeDown(before, "b", "S")).toBe(before);
  });
});

describe("taking a show off", () => {
  const takeDown = (now: Board, name: string) => move(now, name, { grade: "S" });
  const saved = (now: Board) => JSON.parse(JSON.stringify(now));

  it("takes one down from Mt. Rushmore and leaves room up there", () => {
    const down = takeDown(board, "Two");
    expect(down).toEqual({ four: ["One", "Three", "Four"], grades: { Bleach: "S", Baki: "C", Two: "S" }, was: {} });
    expect(restore(board, saved(down))).toEqual(down);
  });

  it("can empty Mt. Rushmore, and it stays that way", () => {
    const empty = board.four.reduce(takeDown, board);
    expect(empty.four).toEqual([]);
    expect(restore(board, saved(empty))).toEqual(empty);
  });

  it("brings it down as one show when it stood for a franchise", () => {
    const up = move(board, "Bleach", { four: 0, as: { label: "Bleach", ids: [269], cover: null } });
    expect(takeDown(up, "Bleach")).not.toHaveProperty("whole");
  });

  it("remembers that one from the list is out", () => {
    const without = takeOut(board, "Baki", true);
    expect(without).toEqual({ four: board.four, grades: { Bleach: "S" }, was: {}, out: { Baki: true } });
    expect(restore(board, saved(without))).toEqual(without);
    expect(changesSince(board, without)).toEqual([{ name: "Baki", from: "C", to: "out" }]);
    expect(restore(board, saved(takeOut(takeDown(board, "One"), "One", true))).four).toEqual(["Two", "Three", "Four"]);
  });

  it("forgets an added one completely", () => {
    const added = move(board, "anime-1", { grade: "A" });
    expect(takeOut(added, "anime-1", false)).toEqual(board);
  });

  it("is back in once it gets a grade", () => {
    const without = takeOut(takeOut(board, "Baki", true), "Bleach", true);
    expect(move(without, "Baki", { grade: "C" }).out).toEqual({ Bleach: true });
    expect(move(move(without, "Baki", { grade: "C" }), "Bleach", { grade: "S" })).toEqual(board);
    expect(restore(board, { ...without, grades: { Baki: "A" } })).toMatchObject({ grades: { Baki: "A" }, out: { Bleach: true } });
  });

  it("keeps the list's four when a save never knew about them", () => {
    expect(restore(board, { four: ["anime-1"], grades: {} }, ["anime-1"]).four).toEqual(board.four);
  });
});

describe("the all-time favorite", () => {
  const favorite = { name: "Baki", why: "The fights." };
  const picked = setFavorite(board, favorite);

  it("stays through grades and a restore, on Mt. Rushmore or not", () => {
    expect(move(picked, "Baki", { grade: "S" }).favorite).toEqual(favorite);
    expect(move(picked, "Baki", { four: 0 }).favorite).toEqual(favorite);
    expect(restore(board, picked).favorite).toEqual(favorite);
  });

  it("goes away with its show, or when it's taken away", () => {
    expect(takeOut(picked, "Baki", true)).not.toHaveProperty("favorite");
    expect(takeOut(picked, "Bleach", true).favorite).toEqual(favorite);
    expect(restore(board, { ...picked, favorite: { name: "Gone" } })).not.toHaveProperty("favorite");
    expect(setFavorite(picked, null)).toEqual(board);
  });

  it("comes along when the owner signs in for the first time", () =>
    expect(joinList(board, picked).favorite).toEqual(favorite));
});

describe("the music", () => {
  const music = "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT";
  const playing = setMusic(board, music);

  it("stays through grades, a restore and the owner's first sign-in", () => {
    expect(move(playing, "Baki", { grade: "S" }).music).toBe(music);
    expect(takeOut(playing, "Baki", true).music).toBe(music);
    expect(restore(board, playing).music).toBe(music);
    expect(joinList(board, playing).music).toBe(music);
  });

  it("goes away when it's taken off, or isn't music", () => {
    expect(setMusic(playing, null)).toEqual(board);
    expect(restore(board, { ...playing, music: "https://evil.example" })).not.toHaveProperty("music");
  });
});

it.each([["  One   line ", "One line"], ["a\r\n\n b", "a\nb"], ["a\nb\nc\nd", "a\nb\nc d"], [" \n ", ""], ["x".repeat(300), "x".repeat(200)]])("tidies the reason %j", (typed, why) =>
  expect(toWhy(typed)).toBe(why));

describe("the color", () => {
  const blue = setAccent(board, "#1f62f0");

  it("stays through every other change", () => {
    expect(move(blue, "Baki", { grade: "S" }).accent).toBe("#1f62f0");
    expect(takeOut(blue, "Baki", true).accent).toBe("#1f62f0");
    expect(restore(board, blue).accent).toBe("#1f62f0");
    expect(joinList(board, blue).accent).toBe("#1f62f0");
  });

  it("goes back to the red, and is never anything but a color", () => {
    expect(setAccent(blue, null)).toEqual(board);
    expect(restore(board, { ...blue, accent: "red;}" })).not.toHaveProperty("accent");
  });
});
