import { expect, it } from "vitest";
import { pairOf, tieOf } from "./connection";

it("gives two people the same row, whoever asks", () => {
  expect(pairOf("mika", "theo")).toEqual({ a: "mika", b: "theo" });
  expect(pairOf("theo", "mika")).toEqual(pairOf("mika", "theo"));
});

it("connects them only once the other one said yes", () => {
  const asked = { askedBy: "mika", acceptedAt: null, refusedBy: null };
  expect(tieOf(null, "mika")).toBe("none");
  expect(tieOf(asked, "mika")).toBe("asked");
  expect(tieOf(asked, "theo")).toBe("asks");
  expect(tieOf({ ...asked, acceptedAt: new Date() }, "theo")).toBe("connected");
});

it("lets only the one who said no ask again", () => {
  const refused = { askedBy: "mika", acceptedAt: null, refusedBy: "theo" };
  expect(tieOf(refused, "mika")).toBe("closed");
  expect(tieOf(refused, "theo")).toBe("none");
});
