import { describe, expect, it } from "vitest";
import { placeFor } from "./place";

describe("placeFor", () => {
  it("goes to the same page on the other side", () => {
    expect(placeFor("manga", "/rankings")).toEqual({ href: "/manga", side: "manga" });
    expect(placeFor("anime", "/manga")).toEqual({ href: "/", side: "anime" });
    expect(placeFor("manga", "/discover")).toEqual({ href: "/manga/discover", side: "manga" });
    expect(placeFor("anime", "/manga/list")).toEqual({ href: "/watch", side: "anime" });
  });
  it("goes to the page with both", () => {
    expect(placeFor("both", "/manga")).toEqual({ href: "/", side: "anime" });
    expect(placeFor("both", "/manga/list")).toEqual({ href: "/watch", side: "anime" });
  });
  it("stays where the page changes by itself", () => {
    for (const into of ["anime", "manga", "both"] as const) for (const here of ["/me", "/settings", "/village/yours"]) expect(placeFor(into, here)).toBeNull();
    expect(placeFor("manga", "/")).toBeNull();
    for (const here of ["/", "/rankings", "/discover", "/manga/discover"]) expect(placeFor("both", here)).toBeNull();
    expect(placeFor("anime", "/watch")).toBeNull();
  });
});
