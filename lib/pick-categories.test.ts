import { describe, expect, it } from "vitest";
import { sayCategories, toggleCategory } from "./pick-categories";

describe("picking categories", () => {
  it("adds one to the others, and takes it off again", () => {
    expect(toggleCategory(["romance"], "comedy")).toEqual(["romance", "comedy"]);
    expect(toggleCategory(["romance", "comedy"], "romance")).toEqual(["comedy"]);
  });
  it("keeps Popular by itself", () => {
    expect(toggleCategory(["romance", "comedy"], "popular")).toEqual(["popular"]);
    expect(toggleCategory(["popular"], "romance")).toEqual(["romance"]);
  });
  it("swaps two that nothing is both of", () => {
    expect(toggleCategory(["shonen", "horror"], "seinen", [["shonen", "seinen"]])).toEqual(["horror", "seinen"]);
  });
  it("says what's picked, in the order of the list", () => {
    expect(sayCategories(["b", "a"], [{ id: "a", name: "Action" }, { id: "b", name: "Sci-fi" }])).toBe("Action + Sci-fi");
  });
});
