import { describe, expect, it } from "vitest";
import { exactFirst, matches } from "./search";

describe("matches", () => {
  it.each([
    ["Samurai Champloo", "champ"],
    ["Samurai Champloo", "champ sam"],
    ["Pokémon", "pokemon"],
    ["JUJUTSU KAISEN", "jujutsu k"],
    ["Hunter x Hunter (2011)", "hunter 2011"],
    ["MUSHI-SHI", "mushishi"],
    ["One-Punch Man", "onepunch"],
  ])("finds %s for %s", (title, typed) => expect(matches(title, typed)).toBe(true));

  it.each([
    ["Bleach", "each"],
    ["Attack on Titan", "ona"],
    ["Bleach", "bleach thousand"],
    ["Bleach", "  "],
  ])("doesn't find %s for %s", (title, typed) => expect(matches(title, typed)).toBe(false));
});

it("puts the one with exactly that title first, and keeps the order otherwise", () => {
  const titles = ["Naruto: Shippuden", "Boruto: Naruto Next Generations", "NARUTO", "Road of Naruto"];
  expect(exactFirst(titles, "naruto", (title) => title)).toEqual(["NARUTO", "Naruto: Shippuden", "Boruto: Naruto Next Generations", "Road of Naruto"]);
});
