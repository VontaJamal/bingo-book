import { describe, expect, it } from "vitest";
import { matches, search } from "./search";

describe("matches", () => {
  it.each([
    ["Samurai Champloo", "champ"],
    ["Samurai Champloo", "champ sam"],
    ["Pokémon", "pokemon"],
    ["JUJUTSU KAISEN", "jujutsu k"],
    ["Hunter x Hunter (2011)", "hunter 2011"],
  ])("finds %s for %s", (title, typed) => expect(matches(title, typed)).toBe(true));

  it.each([
    ["Bleach", "each"],
    ["Bleach", "bleach thousand"],
    ["Bleach", "  "],
  ])("doesn't find %s for %s", (title, typed) => expect(matches(title, typed)).toBe(false));
});

describe("search", () => {
  it("puts titles that begin with it first, and keeps the order otherwise", () => {
    const titles = ["Boruto: Naruto Next Generations", "Naruto", "Road of Naruto", "Naruto: Shippuden"];
    expect(search(titles, "naruto", (title) => title)).toEqual(["Naruto", "Naruto: Shippuden", "Boruto: Naruto Next Generations", "Road of Naruto"]);
  });
});
