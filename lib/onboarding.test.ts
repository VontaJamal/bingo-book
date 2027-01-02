import { expect, test } from "vitest";
import { EMPTY } from "./board";
import type { Anime } from "./catalog";
import { savePicks } from "./landing";
import { nextStep, planOf } from "./onboarding";
import { NOTHING } from "./saved-data";
import { EMPTY_SHELF } from "./shelf";

const anime = (id: number): Anime => ({ id, title: `Show ${id}`, cover: "", color: null, year: 2000, isSequel: false });
const four = [1, 2, 3, 4].map(anime);
const adult = { hasName: false, isTeen: false };

test("someone who signs in first gets every question", () => {
  expect(planOf(NOTHING, adult)).toEqual(["into", "pick", "grade", "name", "village", "done"]);
});

test("someone under 18 isn't asked about the Village", () => {
  expect(planOf(NOTHING, { hasName: false, isTeen: true })).toEqual(["into", "pick", "grade", "name", "done"]);
});

test("what they did on the landing page isn't asked again", () => {
  const whole = savePicks(NOTHING, { four, graded: [], whole: {} });
  expect(planOf(whole, adult)).toEqual(["name", "village", "done"]);
  const started = savePicks(NOTHING, { four: four.slice(0, 2), graded: [], whole: {} });
  expect(planOf(started, adult)).toEqual(["pick", "grade", "name", "village", "done"]);
  const graded = savePicks(NOTHING, { four: [], graded: [{ anime: anime(5), grade: "A" }], whole: {} });
  expect(planOf(graded, adult)).toEqual(["pick", "name", "village", "done"]);
});

test("someone who came back to it goes on where they were", () => {
  expect(planOf({ ...NOTHING, manga: { ...EMPTY_SHELF, into: "anime" } }, adult)[0]).toBe("pick");
  expect(planOf({ ...NOTHING, board: EMPTY, manga: { ...EMPTY_SHELF, into: "manga", four: ["manga-1", "manga-2", "manga-3", "manga-4"] } }, adult)[0]).toBe("name");
});

test("someone with a name isn't asked for one", () => {
  expect(planOf(NOTHING, { hasName: true, isTeen: false })).toEqual(["into", "pick", "grade", "done"]);
});

test("someone only into manga skips the Village", () => {
  const plan = planOf(NOTHING, adult);
  expect(nextStep(plan, "name", "manga")).toBe("done");
  expect(nextStep(plan, "name", "both")).toBe("village");
  expect(nextStep(plan, "done", "anime")).toBe("done");
});
