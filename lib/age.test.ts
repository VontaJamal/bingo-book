import { expect, it } from "vitest";
import { ageOf, bornBefore, bornYears, isTeen, isUnasked, readBorn, VILLAGE_AGE } from "./age";

const NOW = new Date("2026-12-28T12:00:00Z");

it("reads any month that someone alive could be born in", () => {
  expect(readBorn("4", "1990", NOW)).toBe(199004);
  expect(readBorn("12", "2026", NOW)).toBe(202612);
  for (const [month, year] of [["", "1990"], ["4", ""], ["13", "1990"], ["0", "1990"], ["4", "90"], ["1", "2027"], ["1", "1890"], ["4", "teen"]] as const) expect(readBorn(month, year, NOW)).toBeNull();
});

it("offers every year from this one, and each of them can be picked", () => {
  const years = bornYears(NOW);
  expect(years[0]).toBe(2026);
  expect(years.every((year) => readBorn("12", `${year}`, NOW) !== null)).toBe(true);
});

it("only stops accounts that were made since everyone is asked first", () => {
  expect(isUnasked({ born: null, createdAt: new Date("2026-12-30T00:00:00Z") })).toBe(true);
  expect(isUnasked({ born: 201606, createdAt: new Date("2026-12-30T00:00:00Z") })).toBe(false);
  expect(isUnasked({ born: null, createdAt: new Date("2026-12-28T00:00:00Z") })).toBe(false);
});

it("knows how old someone is as time goes by", () => {
  expect(ageOf(201012, NOW)).toBe(15);
  expect(ageOf(201012, new Date("2027-01-01T00:00:00Z"))).toBe(16);
});

it("keeps someone out of the Village until they're old enough, and lets them in by itself", () => {
  const year = NOW.getUTCFullYear() - VILLAGE_AGE;
  expect(isTeen(year * 100 + 11, NOW)).toBe(false);
  expect(isTeen(year * 100 + 12, NOW)).toBe(true);
  expect(isTeen(year * 100 + 12, new Date("2027-01-01T00:00:00Z"))).toBe(false);
  expect(isTeen(null, NOW)).toBe(false);
});

it("means the same in the database as in ageOf, in every month", () => {
  for (let month = 0; month < 12; month++) {
    const now = new Date(Date.UTC(2026, month, 15));
    for (let born = 200701; born <= 201012; born = born % 100 === 12 ? born + 89 : born + 1) expect(born < bornBefore(now)).toBe(ageOf(born, now) >= VILLAGE_AGE);
  }
});
