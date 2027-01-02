import { describe, expect, it } from "vitest";
import { addPage, type Anime } from "./catalog";
import { type MangaDetailsMedia, toLength, toMakers, toMangaDetails, toMangaVariables } from "./manga";
import { boardOf, isDue, sayChapter, withListed } from "./shelf";

const media = (more: object = {}) => ({
  id: 1, format: "MANGA", status: "FINISHED", title: { english: "One", romaji: "Ichi" }, coverImage: { large: "l", extraLarge: "x", color: null }, startDate: { year: 1999 },
  chapters: 108, volumes: 12, countryOfOrigin: "JP", description: "A<br>story", bannerImage: null, genres: ["Drama"], staff: { edges: [] }, relations: { edges: [] }, ...more,
}) as MangaDetailsMedia;
const by = (...edges: [string, string][]) => toMakers(edges.map(([role, full]) => ({ role, node: { name: { full } } })));

describe("what the catalog is asked", () => {
  it("leaves out novels, and what isn't out yet", () => {
    expect(toMangaVariables({ manga: "horror" }, 2)).toMatchObject({ page: 2, format_in: ["MANGA", "ONE_SHOT"], genre_in: ["Horror"], status_not_in: ["NOT_YET_RELEASED", "CANCELLED"] });
    expect(toMangaVariables({ manga: "running" }, 1)).not.toHaveProperty("status_not_in");
  });
  it("asks for what's in several categories at once", () => {
    const asked = toMangaVariables({ manga: ["comedy", "finished", "romance", "seinen"] }, 1);
    expect(asked).toMatchObject({ genre_in: ["Romance", "Comedy"], tag_in: ["Seinen"], status: "FINISHED" });
    expect(asked).not.toHaveProperty("status_not_in");
  });
  it("finds anything by name", () => {
    const asked = toMangaVariables({ manga: "search", text: "nana" }, 1);
    expect(asked).toMatchObject({ search: "nana" });
    expect(asked).not.toHaveProperty("status_not_in");
  });
  it("keeps every manga of a page once", () => {
    const one = { id: 1, title: "One" } as Anime;
    expect(addPage([one], [one, { ...one, id: 2 }], { manga: "popular" }).map(({ id }) => id)).toEqual([1, 2]);
  });
});

describe("one manga", () => {
  it("says how long it is once that's known", () => {
    expect(toLength(media())).toBe("12 volumes");
    expect(toLength(media({ volumes: null, chapters: 1 }))).toBe("1 chapter");
    expect(toLength(media({ status: "RELEASING", volumes: null, chapters: null }))).toBe("Still coming out");
  });
  it("says who made it, without assistants and translators", () => {
    expect(by(["Story & Art", "Ai Yazawa"], ["Assistant", "Someone"])).toBe("Ai Yazawa");
    expect(by(["Story", "Tsugumi Ohba"], ["Art", "Takeshi Obata"], ["Translator (English)", "Someone"])).toBe("Story by Tsugumi Ohba, art by Takeshi Obata");
    expect(by(["Translator (English)", "Someone"])).toBeNull();
  });
  it("links to its first anime and to other manga, and to nothing for adults", () => {
    const node = (id: number, type: string, year: number, more: object = {}) => ({ ...media({ id, startDate: { year } }), type, isAdult: false, ...more });
    const details = toMangaDetails(media({
      countryOfOrigin: "KR",
      relations: { edges: [
        { relationType: "ADAPTATION", node: node(5, "ANIME", 2010) }, { relationType: "ADAPTATION", node: node(4, "ANIME", 2001) },
        { relationType: "SEQUEL", node: node(6, "MANGA", 2005) }, { relationType: "SPIN_OFF", node: node(7, "MANGA", 2006, { isAdult: true }) }, { relationType: "CHARACTER", node: node(8, "MANGA", 2007) },
      ] },
    }));
    expect(details.kind).toBe("Manhwa");
    expect(details.anime?.id).toBe(4);
    expect(details.related.map(({ id }) => id)).toEqual([6]);
  });
});

it("only has manga on the board that are on the shelf", () => {
  const seen = [1, 2].map((id) => ({ id })) as Anime[];
  expect(boardOf({ seen, four: ["manga-1", "manga-9", "manga-1"], grades: { "manga-1": "A", "manga-2": "B", "manga-9": "C" }, was: {} })).toMatchObject({ four: ["manga-1"], grades: { "manga-2": "B" } });
});

describe("the reading list", () => {
  const one = (id: number, more: object = {}) => ({ id, title: `${id}`, ...more }) as Anime;
  it("keeps the place of what they're reading, and moves what they start to the end", () => {
    expect(withListed([one(1, { episode: 3 }), one(2)], one(1, { episode: 4 })).map(({ id }) => id)).toEqual([1, 2]);
    expect(withListed([one(1), one(2)], one(1, { episode: 0 }))).toEqual([one(2), one(1, { episode: 0 })]);
    expect(withListed([one(1, { episode: 3 })], { ...one(1), episode: undefined! })).toEqual([one(1)]);
  });
  it("says the chapter, and how many there are when that's known", () => {
    expect(sayChapter(one(1, { episode: 12, total: 108 }))).toBe("Chapter 12 of 108");
    expect(sayChapter(one(1, { episode: 12 }))).toBe("Chapter 12");
    expect(sayChapter(one(1, { episode: 0 }))).toBe("Not started yet");
  });
});

describe("asking about a grade again", () => {
  it("waits for the end of the next part", () => {
    expect(isDue(10, 12, 30)).toBe(false);
    expect(isDue(10, 30, 30)).toBe(true);
    expect(isDue(30, 30, 30)).toBe(false); // they answered
    expect(isDue(30, 30, 10)).toBe(false); // the part before
  });
  it("asks once they're done with all of it", () => {
    expect(isDue(30, undefined, 108)).toBe(true);
    expect(isDue(30, undefined, null)).toBe(true);
    expect(isDue(30, 40, null)).toBe(false);
  });
  it("leaves a grade from before alone", () => expect(isDue(undefined, 30, 30)).toBe(false));
});
