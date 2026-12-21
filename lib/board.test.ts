import { describe, expect, it } from "vitest";
import data from "../data/anime_list.json";
import { type Board, byRank, move, restore, toBoard, toRows, toSlug } from "./board";

const board: Board = {
  four: ["One", "Two", "Three", "Four"],
  grades: { Bleach: "S", Baki: "C" },
};

describe("move", () => {
  it("regrades a show", () => {
    expect(move(board, "Baki", { grade: "C-" }).grades).toEqual({ Bleach: "S", Baki: "C-" });
  });

  it("puts a show on the mountain and sends the old one to S", () => {
    expect(move(board, "Bleach", { four: 1 })).toEqual({
      four: ["One", "Bleach", "Three", "Four"],
      grades: { Baki: "C", Two: "S" },
    });
  });

  it("swaps two of the four", () => {
    expect(move(board, "One", { four: 3 }).four).toEqual(["Four", "Two", "Three", "One"]);
  });

  it("never leaves the mountain with fewer than four", () => {
    expect(move(board, "One", { grade: "A" })).toEqual(board);
    expect(move(board, "One", { four: 0 })).toEqual(board);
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
    expect(restore(board, saved)).toEqual({ four: board.four, grades: { Bleach: "S", Baki: "D" } });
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
  expect(byRank({ four: ["W", "X", "Y", "Z"], grades: { Late: "B", Second: "A+", First: "S" } }))
    .toEqual(["W", "X", "Y", "Z", "First", "Second", "Late"]);
});
