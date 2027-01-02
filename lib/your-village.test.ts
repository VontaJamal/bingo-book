import { describe, expect, it } from "vitest";
import { arrange, MOST_GROUP_NAME, type Neighbor, MOST_FRONT, readFront, readGroup, readId } from "./your-village";

const someone = (name: string, likes: number): Neighbor => ({ name, handle: name.toLowerCase(), four: [], likes });
const people = [someone("Zoë", 3), someone("Ben", 9), someone("Ana Lee", 0)];
const names = (how: Partial<Parameters<typeof arrange>[1]>) => arrange(people, { find: "", sort: "newest", ...how }).map(({ name }) => name);

describe("arrange", () => {
  it("keeps the newest first, and leaves the list it got alone", () => {
    expect(names({ sort: "name" })).toEqual(["Ana Lee", "Ben", "Zoë"]);
    expect(names({ sort: "alike" })).toEqual(["Ben", "Zoë", "Ana Lee"]);
    expect(names({})).toEqual(["Zoë", "Ben", "Ana Lee"]);
  });
  it("finds a name by any of its words, without the accents", () => {
    expect(names({ find: "zoe" })).toEqual(["Zoë"]);
    expect(names({ find: " lee " })).toEqual(["Ana Lee"]);
    expect(names({ find: "nobody" })).toEqual([]);
    expect(names({ find: "★" })).toEqual([]);
  });
  it("shows only who's in a group, also an empty one", () => {
    expect(names({ only: ["ben", "gone"] })).toEqual(["Ben"]);
    expect(names({ only: [] })).toEqual([]);
  });
});

describe("readGroup", () => {
  it("tidies the name and drops doubles", () => expect(readGroup({ name: "  My \n family ", handles: ["a", "a"] })).toEqual({ name: "My family", handles: ["a"] }));
  it("refuses what the page wouldn't send", () => {
    for (const bad of [null, 1, {}, { name: " ", handles: [] }, { name: "a".repeat(MOST_GROUP_NAME + 1), handles: [] }, { name: "a", handles: [1] }, { name: "a", handles: "b" }, { id: 4, name: "a", handles: [] }]) expect(readGroup(bad)).toBeNull();
    expect(readId({ id: "x" })).toBe("x");
    expect(readId({ id: "" })).toBeNull();
    expect(readId(null)).toBeNull();
  });
});

it("reads who's picked for the profile, in order, and no more than fit", () => {
  expect(readFront({ handles: ["b", "a", "b"] })).toEqual(["b", "a"]);
  expect(readFront({ handles: [] })).toEqual([]);
  for (const bad of [null, {}, { handles: "a" }, { handles: [1] }, { handles: Array.from({ length: MOST_FRONT + 1 }, (_, i) => `p${i}`) }]) expect(readFront(bad)).toBeNull();
});
