import { afterEach, describe, expect, it, vi } from "vitest";
import { CatalogBusyError, fetchPage, isLaterSeason, toVariables } from "./catalog";

const media = (id: number, english: string | null, romaji = "Romaji") => ({
  id,
  title: { english, romaji },
  coverImage: { large: `https://covers.test/${id}.jpg`, color: null },
  startDate: { year: 2020 },
});

const answer = (items: unknown[], hasNextPage = false) =>
  Response.json({ data: { Page: { pageInfo: { hasNextPage }, media: items } } });

const stubFetch = (response: Response) => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

afterEach(() => vi.unstubAllGlobals());

describe("isLaterSeason", () => {
  it.each([
    "Attack on Titan Season 2",
    "Attack on Titan Final Season",
    "Haikyu!! 2nd Season",
    "Dr. Stone: New World Part 2",
    "Overlord II",
    "Mob Psycho 100 II",
    "KONOSUBA 2",
  ])("hides %s", (title) => expect(isLaterSeason(title)).toBe(true));

  it.each([
    "Attack on Titan",
    "Kaiju No. 8",
    "86",
    "Mob Psycho 100",
    "Castlevania: Nocturne",
    "Naruto: Shippuden",
    "Eyeshield 21",
    "Ranma 1/2",
  ])("keeps %s", (title) => expect(isLaterSeason(title)).toBe(false));
});

describe("toVariables", () => {
  it("asks for a category by popularity", () => {
    expect(toVariables({ category: "mecha" }, 2)).toEqual({
      page: 2, perPage: 50, sort: ["POPULARITY_DESC"], genre_in: ["Mecha"],
    });
  });

  it("asks for a search by best match", () => {
    expect(toVariables({ search: "bleach" }, 1)).toMatchObject({
      search: "bleach", sort: ["SEARCH_MATCH", "POPULARITY_DESC"],
    });
  });
});

describe("fetchPage", () => {
  it("uses the English title and falls back to the Japanese one", async () => {
    stubFetch(answer([media(1, "Bleach"), media(2, null, "Gintama")], true));
    const page = await fetchPage({ category: "popular" }, 1);
    expect(page.anime.map((a) => a.title)).toEqual(["Bleach", "Gintama"]);
    expect(page.hasMore).toBe(true);
  });

  it("hides later seasons in a category but not in a search", async () => {
    const seasons = [media(1, "Attack on Titan"), media(2, "Attack on Titan Season 2")];
    stubFetch(answer(seasons));
    expect((await fetchPage({ category: "action" }, 1)).anime).toHaveLength(1);
    stubFetch(answer(seasons));
    expect((await fetchPage({ search: "attack on titan" }, 1)).anime).toHaveLength(2);
  });

  it("says how long to wait when the catalog is busy", async () => {
    stubFetch(new Response(null, { status: 429, headers: { "Retry-After": "30" } }));
    const error = await fetchPage({ category: "popular" }, 1).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CatalogBusyError);
    expect((error as CatalogBusyError).retryAfterSeconds).toBe(30);
  });

  it("passes on the catalog's own error", async () => {
    stubFetch(Response.json({ data: null, errors: [{ message: "Bad query" }] }, { status: 400 }));
    await expect(fetchPage({ category: "popular" }, 1)).rejects.toThrow("Bad query");
  });
});
