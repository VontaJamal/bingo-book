import { expect, it } from "vitest";
import { familyHref, isKey, readRequest, readReturn, sayParents } from "./family";

const key = "a".repeat(30) + "-_";

it("only reads what a family link can do", () => {
  for (const ask of [{ do: "make", role: "mom" }, { do: "open", key }, { do: "finish", code: "012345" }, { do: "end", id: "1" }]) expect(readRequest(ask)).toEqual(ask);
  // A role is never someone's own words.
  for (const wrong of [null, "make", {}, { do: "make", role: "your friend Kim" }, { do: "make", role: "toString" }, { do: "open", key: `${key}x` }, { do: "finish", code: "12345" }, { do: "finish", code: 123456 }, { do: "end" }]) expect(readRequest(wrong)).toBeNull();
});

it("only sends someone back to a family link", () => {
  expect(isKey(key)).toBe(true);
  expect(readReturn(familyHref(key))).toBe(`/family/${key}`);
  for (const wrong of ["https://example.com", `//example.com/family/${key}`, `/family/${key}?x`, `/family/../${key}`, "/me", [familyHref(key)], undefined]) expect(readReturn(wrong)).toBeNull();
});

it("says who can see a profile", () => {
  expect(sayParents(["mom"])).toBe("your mom");
  expect(sayParents(["mom", "dad", "mom"])).toBe("your mom and your dad");
});
