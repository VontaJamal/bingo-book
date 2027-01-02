import { expect, it } from "vitest";
import { ageOf, bornYears, grownUp, hasDay, isTeen, isUnasked, readBorn, VILLAGE_AGE } from "./age";

const NOW = new Date("2026-12-28T12:00:00Z");

it("reads any date that someone alive could be born on", () => {
  expect(readBorn("4", "9", "1990", NOW)).toBe(19900409);
  expect(readBorn("12", "28", "2026", NOW)).toBe(20261228);
  expect(readBorn("2", "29", "2008", NOW)).toBe(20080229);
  const wrong = [["", "1", "1990"], ["4", "", "1990"], ["4", "1", ""], ["13", "1", "1990"], ["4", "31", "1990"], ["2", "29", "2007"], ["4", "0", "1990"], ["4", "32", "1990"], ["4", "1", "90"], ["12", "29", "2026"], ["1", "1", "1890"], ["4", "1", "teen"]] as const;
  for (const [month, day, year] of wrong) expect(readBorn(month, day, year, NOW)).toBeNull();
});

it("knows which days a month has", () => {
  expect([hasDay("2", "30", "2008"), hasDay("2", "29", "2007"), hasDay("2", "29", "2008"), hasDay("12", "31", "2007")]).toEqual([false, false, true, true]);
});

it("offers every year from this one, and each of them can be picked", () => {
  const years = bornYears(NOW);
  expect(years[0]).toBe(2026);
  expect(years.every((year) => readBorn("12", "28", `${year}`, NOW) !== null)).toBe(true);
});

it("only stops accounts that were made since everyone is asked first", () => {
  expect(isUnasked({ born: null, createdAt: new Date("2026-12-30T00:00:00Z") })).toBe(true);
  expect(isUnasked({ born: 201606, createdAt: new Date("2026-12-30T00:00:00Z") })).toBe(false);
  expect(isUnasked({ born: null, createdAt: new Date("2026-12-28T00:00:00Z") })).toBe(false);
});

it("counts from the birthday itself, once it's that day everywhere", () => {
  expect(ageOf(20101228, new Date("2026-12-28T11:59:00Z"))).toBe(15);
  expect(ageOf(20101228, NOW)).toBe(16);
  expect(ageOf(20080229, new Date("2026-02-28T12:00:00Z"))).toBe(17);
  expect(ageOf(20080229, new Date("2026-03-01T12:00:00Z"))).toBe(18);
});

it("counts from the month after when it only knows the month", () => {
  expect(ageOf(201012, new Date("2026-12-31T12:00:00Z"))).toBe(15);
  expect(ageOf(201012, new Date("2027-01-01T12:00:00Z"))).toBe(16);
});

it("keeps someone out of the Village until they're old enough, and lets them in by itself", () => {
  const year = NOW.getUTCFullYear() - VILLAGE_AGE;
  expect([year * 100 + 11, year * 10_000 + 1228, null].map((born) => isTeen(born, NOW))).toEqual([false, false, false]);
  expect([year * 100 + 12, year * 10_000 + 1229].map((born) => isTeen(born, NOW))).toEqual([true, true]);
});

it("means the same in the database as in ageOf, on every day", () => {
  for (let at = Date.UTC(2026, 0, 1, 12); at < Date.UTC(2027, 1, 1); at += 86_400_000) {
    const now = new Date(at);
    const { full, day, month } = grownUp(now);
    for (let born = Date.UTC(2007, 11, 1); born < Date.UTC(2009, 2, 1); born += 86_400_000) {
      const date = Number(new Date(born).toISOString().slice(0, 10).replaceAll("-", ""));
      for (const one of [date, Math.floor(date / 100)]) expect(one < month || (one >= full && one <= day)).toBe(!isTeen(one, now));
    }
  }
});
