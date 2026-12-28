import { describe, expect, it } from "vitest";
import { gather, isFranchise, type LinkedEntry, moreOf, nameFranchise } from "./franchise";
import { readShow, type SavedSeason } from "./seasons";

type Link = [relationType: string, id: number];
const TITLES: Record<number, string> = {
  1: "Bleach", 2: "BLEACH: Thousand-Year Blood War", 3: "BLEACH: Thousand-Year Blood War - The Separation",
  4: "Bleach the Movie: Fade to Black", 5: "Jump Festa Crossover", 6: "One Piece", 7: "Burn the Witch", 8: "Naruto",
};
const node = (id: number, format = "TV") => ({
  id, type: "ANIME", format, isAdult: false,
  title: { english: TITLES[id] ?? `Show ${id}`, romaji: null },
  startDate: { year: 2000 + id },
  coverImage: { large: "", extraLarge: "", color: null },
});
const entry = (id: number, ...links: Link[]): LinkedEntry => ({
  ...node(id),
  relations: { edges: links.map(([relationType, to]) => ({ relationType, node: node(to) })) },
});
const ids = (id: number, ...entries: LinkedEntry[]) =>
  gather(id, new Map(entries.map((one) => [one.id, one]))).found.map((one) => one.id).sort();

describe("gather", () => {
  const bleach = entry(1, ["SEQUEL", 2], ["SIDE_STORY", 4], ["SPIN_OFF", 7], ["SIDE_STORY", 5], ["CHARACTER", 8]);
  const war = entry(2, ["PREQUEL", 1], ["SEQUEL", 3]);
  const crossover = entry(5, ["PARENT", 6], ["PARENT", 1]);

  it("follows sequels and keeps spinoffs", () => {
    expect(ids(1, bleach, war)).toEqual([1, 2, 3, 4, 5, 7]);
  });

  it("asks about what it hasn't followed yet", () => {
    expect(gather(1, new Map()).unasked).toEqual([1]);
    expect(gather(1, new Map([[1, bleach]])).unasked.sort()).toEqual([2, 4]);
  });

  it("doesn't walk through a crossover into another franchise", () => {
    expect(ids(1, bleach, war, crossover)).not.toContain(6);
  });

  it("takes a vague link only to a series or film with the franchise's name", () => {
    const vague = entry(1, ["OTHER", 3], ["OTHER", 6]);
    expect(ids(1, vague)).toEqual([1, 3]);
    const trailer = { relationType: "OTHER", node: node(4, "ONA") };
    vague.relations.edges.push(trailer);
    expect(ids(1, vague)).toEqual([1, 3]);
  });

  it("finds the first show from a later one", () => {
    const found = gather(3, new Map([[3, entry(3, ["PREQUEL", 2])], [2, war], [1, bleach]]));
    expect(found.label).toBe("Bleach");
    expect(found.found.map(({ id }) => id)).toContain(4);
  });
});

describe("nameFranchise", () => {
  it.each([
    ["Naruto: Shippuden", ["Naruto"], "Naruto"],
    ["Dragon Ball Z", ["Dragon Ball", "Dragon Ball GT"], "Dragon Ball"],
    ["Code Geass: Lelouch of the Rebellion", [], "Code Geass"],
    ["Hunter x Hunter (2011)", [], "Hunter x Hunter"],
    ["Attack on Titan Season 2", [], "Attack on Titan"],
    ["Yu-Gi-Oh!", ["Yu-Gi-Oh! GX"], "Yu-Gi-Oh!"],
  ])("%s", (title, others, name) => {
    expect(nameFranchise(title, others)).toBe(name);
  });
});

it("needs more than a special to be a franchise", () => {
  const part = (id: number, format: string) => ({ id, title: "", year: null, format, cover: { id, title: "", large: "", extraLarge: "", color: null } });
  expect(isFranchise({ label: "", parts: [part(1, "TV series"), part(2, "Special")] }, 1)).toBe(false);
  expect(isFranchise({ label: "", parts: [part(1, "TV series"), part(2, "Movie")] }, 1)).toBe(true);
});

describe("moreOf", () => {
  const one = (id: number, title: string, format: string, year = 2000 + id) => ({ id, title, year, format, cover: "" });
  const part = (id: number, title: string, format: string) => ({ id, title, year: 2000 + id, format, cover: { id, title, large: "", extraLarge: "", color: null } });
  const show = (name: string, ...ids: number[]) => readShow(ids.map((id, i): SavedSeason => [id, i ? `${name} Season ${i + 1}` : name, "", null, 12, 20000101 + id * 10_000, i + 1, 0]), 20261228);
  const hero = show("Hero", 1, 2, 3);
  const spinoff = show("Hero: Vigilantes", 8, 9);
  const showOf = (id: number) => [hero, spinoff].find(({ seasons }) => seasons.some((season) => season.id === id));
  const parts = [part(1, "Hero", "TV series"), part(2, "Hero Season 2", "TV series"), part(3, "Hero Season 3", "TV series"), part(4, "Hero: Film 1", "Movie"), part(5, "Hero: Film 2", "Movie"), part(6, "Hero: Training", "OVA"), part(8, "Hero: Vigilantes", "TV series"), part(9, "Hero: Vigilantes Season 2", "TV series")];

  it("has the show and every other film on a film's page", () => {
    const more = moreOf(4, [one(7, "Hero: Film 1 Specials", "OVA"), one(2, "Hero Season 2", "TV series")], parts, undefined, showOf);
    expect(more.map(({ id, title }) => [id, title])).toEqual([[1, "Hero"], [8, "Hero: Vigilantes"], [5, "Hero: Film 2"], [7, "Hero: Film 1 Specials"]]);
  });

  it("leaves out the seasons that are at the top of the page", () => {
    expect(moreOf(2, [one(1, "Hero", "TV series"), one(6, "Hero: Training", "OVA")], parts, hero, showOf).map(({ id }) => id)).toEqual([8, 4, 5, 6]);
  });

  it("keeps the linked seasons on a page without a place for them", () => {
    expect(moreOf(1, [one(2, "Hero Season 2", "TV series")], parts, undefined, showOf).map(({ title }) => title)).toEqual(["Hero Season 2", "Hero: Vigilantes", "Hero: Film 1", "Hero: Film 2"]);
  });
});

it("has all the films that tell a story again", () => {
  const film = (id: number) => ({ relationType: id === 11 ? "ALTERNATIVE" : "SEQUEL", node: { ...node(id, "MOVIE"), title: { english: `Rebuild ${id}`, romaji: null } } });
  const show = { ...entry(10), relations: { edges: [film(11)] } };
  const first = { ...entry(11), relations: { edges: [film(12)] } };
  expect(gather(10, new Map([[10, show], [11, first]])).found.map(({ id }) => id)).toEqual([10, 11, 12]);
});
