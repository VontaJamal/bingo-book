import { afterEach, describe, expect, it, vi } from "vitest";
import { addPage, type Anime, CatalogBusyError, fetchPage, isLaterSeason, toPlainText, toVariables } from "./catalog";

const media = (id: number, english: string | null, romaji = "Romaji") => ({
  id,
  title: { english, romaji },
  coverImage: { large: `https://covers.test/${id}.jpg`, color: null },
  startDate: { year: 2020 },
  relations: { edges: [] },
});

const show = (id: number, title: string, isSequel = false): Anime => ({
  id, title, isSequel, cover: "", color: null, year: null,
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
    "Date A Live V",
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

  it("knows a sequel by the anime that comes before it", async () => {
    const edge = (relationType: string, type: string) => ({ relationType, node: { type } });
    stubFetch(answer([
      { ...media(1, "Dr. STONE New World"), relations: { edges: [edge("PREQUEL", "ANIME")] } },
      { ...media(2, "Dr. STONE"), relations: { edges: [edge("SEQUEL", "ANIME"), edge("PREQUEL", "MANGA")] } },
    ]));
    const page = await fetchPage({ category: "popular" }, 1);
    expect(page.anime.map((a) => a.isSequel)).toEqual([true, false]);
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

describe("addPage", () => {
  const category = { category: "popular" } as const;
  const titles = (list: Anime[]) => list.map((a) => a.title);

  it("hides a sequel once its show is loaded, whatever the page", () => {
    const first = addPage([], [show(1, "Tokyo Ghoul"), show(2, "HAIKYU!! TO THE TOP", true)], category);
    const both = addPage(first, [show(3, "HAIKYU!!"), show(4, "Tokyo Ghoul √A", true)], category);
    expect(titles(both)).toEqual(["Tokyo Ghoul", "HAIKYU!!"]);
  });

  it("keeps shows that only share a first word, and sequels with their own name", () => {
    const list = [show(1, "Monster"), show(2, "Monster Musume"), show(3, "Fate/Zero"), show(4, "Fate/stay night: Unlimited Blade Works", true)];
    expect(addPage([], list, category)).toEqual(list);
  });

  it("shows every season in a search, once", () => {
    const seasons = [show(1, "Overlord"), show(2, "Overlord II", true)];
    expect(addPage(seasons, seasons, { search: "overlord" })).toEqual(seasons);
    expect(titles(addPage([], seasons, category))).toEqual(["Overlord"]);
  });
});

describe("toPlainText", () => {
  it("keeps the story and drops the markup, credit and notes", () => {
    const text = 'One.<br><br>\n<i>Two</i> &amp; &quot;three&quot;.<br><br>(Source: Somewhere)<br><br><b>Note:</b> Aired early.';
    expect(toPlainText(text)).toBe('One.\n\nTwo & "three".');
  });
});
