import { describe, expect, it } from "vitest";
import data from "../data/anime_list.json";
import { type AnimeList, checked, RUSHMORE } from "./rankings";

const four = ["One", "Two", "Three", "Four"];
const list = (extra: AnimeList["anime"] = [], over: Partial<AnimeList> = {}): AnimeList => ({
  owner: "Test",
  mt_rushmore: four,
  total: four.length + extra.length,
  anime: [...four.map((name) => ({ name, grade: RUSHMORE })), ...extra],
  ...over,
});

describe("checked", () => {
  it("accepts the real list", () => {
    expect(checked(data)).toBe(data);
  });

  it.each([
    ["an unknown grade", list([{ name: "X", grade: "Z" }]), /unknown grade/],
    ["a duplicate", list([{ name: "X", grade: "A" }, { name: "X", grade: "B" }]), /listed twice/],
    ["a wrong total", list([], { total: 9 }), /total says 9/],
    ["a fifth Rushmore grade", list([{ name: "X", grade: RUSHMORE }]), /isn't in mt_rushmore/],
    ["three on the mountain", list([], { mt_rushmore: four.slice(0, 3), anime: four.slice(0, 3).map((name) => ({ name, grade: RUSHMORE })), total: 3 }), /exactly 4/],
    ["a Rushmore pick with a normal grade", list([{ name: "X", grade: "A" }], { mt_rushmore: ["One", "Two", "Three", "X"], anime: [...four.slice(0, 3).map((name) => ({ name, grade: RUSHMORE })), { name: "X", grade: "A" }], total: 4 }), /isn't graded/],
  ])("refuses %s", (_, bad, message) => {
    expect(() => checked(bad)).toThrow(message);
  });
});
