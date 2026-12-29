import { expect, it } from "vitest";
import { ageCookie, ageOf, answerFor, readBorn, toAnswer } from "./age";

const NOW = new Date("2026-12-28T12:00:00Z");

it("lets in who's 13 or older, and keeps nothing about the rest", () => {
  expect(answerFor("11", "2013", NOW)).toBe(201311);
  expect(answerFor("4", " 1990 ", NOW)).toBe(199004);
  // Their birthday may still be this week.
  expect(answerFor("12", "2013", NOW)).toBe("under");
  expect(answerFor("12", "2026", NOW)).toBe("under");
});

it("asks again when nobody was born then", () => {
  for (const [month, year] of [["", "1990"], ["4", ""], ["13", "1990"], ["0", "1990"], ["4", "90"], ["1", "2027"], ["1", "1890"], ["4", "teen"]] as const) expect(answerFor(month, year, NOW)).toBeNull();
});

it("keeps the month of someone young who already has a profile", () => {
  expect(readBorn("6", "2016", NOW)).toBe(201606);
  expect(readBorn("1", "2027", NOW)).toBeNull();
});

it("knows how old someone is as time goes by", () => {
  expect(ageOf(201012, NOW)).toBe(15);
  expect(ageOf(201012, new Date("2027-01-01T00:00:00Z"))).toBe(16);
});

it("checks the cookie again", () => {
  expect(toAnswer("199004", NOW)).toBe(199004);
  expect(["under", "202001"].map((value) => toAnswer(value, NOW))).toEqual(["under", "under"]);
  expect(["ok", "199013", "1990", "", undefined].map((value) => toAnswer(value, NOW))).toEqual([null, null, null, null, null]);
  expect(ageCookie(199004, true)).toBe("age=199004; Path=/; Max-Age=3600; SameSite=Lax; Secure");
  expect(ageCookie("under", false)).toBe("age=under; Path=/; Max-Age=86400; SameSite=Lax");
});
