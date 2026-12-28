import { describe, expect, it } from "vitest";
import { matches, searched } from "./search";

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

describe("searched", () => {
  const find = (typed: string, ...shows: string[][]) => searched(shows, typed, (names) => names).map(([title]) => title);
  const grimgar = ["Grimgar of Fantasy and Ash", "Hai to Gensou no Grimgar"];
  const titan = ["Attack on Titan", "Shingeki no Kyojin", "進撃の巨人", "AoT", "SnK"];

  it("puts the one with exactly that title first, and the ones that start like it before the rest", () => {
    expect(find("naruto", ["Boruto: Naruto Next Generations"], ["Naruto: Shippuden"], ["NARUTO"], ["Road of Naruto"]))
      .toEqual(["NARUTO", "Naruto: Shippuden", "Boruto: Naruto Next Generations", "Road of Naruto"]);
  });

  it("goes by the start of the title people see when only a few letters are typed", () => {
    const shows = [grimgar, ["Snow White with the Red Hair"], ["HAIKYU!!", "Haikyuu!!"], ["Haibane Renmei"]];
    expect(find("hai", ...shows)).toEqual(["HAIKYU!!", "Haibane Renmei"]);
    expect(find("hai", grimgar)).toEqual([]);
  });

  it("doesn't put another name before titles that start like it", () => {
    expect(find("one", ["One-Punch Man"], ["ONE PIECE"], ["001", "One"])).toEqual(["One-Punch Man", "ONE PIECE", "001"]);
  });

  it("still finds a word further along", () => {
    expect(find("champ", ["Samurai Champloo"], ["Bleach"])).toEqual(["Samurai Champloo"]);
    expect(find("hun", ["Rage Hunters"], ["Bleach"])).toEqual(["Rage Hunters"]);
  });

  it.each(["shingeki", "shingeki no k", "kyojin", "進撃", "aot", "SNK"])("finds Attack on Titan by %s", (typed) => {
    expect(find(typed, ["Bleach", "BLEACH"], titan, grimgar)).toEqual(["Attack on Titan"]);
  });

  it("finds Haikyu however it's spelled", () => {
    for (const typed of ["haik", "haikyu", "haikyuu"]) expect(find(typed, grimgar, ["HAIKYU!!", "Haikyuu!!"])).toEqual(["HAIKYU!!"]);
  });
});
