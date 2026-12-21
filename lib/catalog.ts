/**
 * The anime catalog. Everything that knows about AniList lives in this file, so
 * changing catalogs means rewriting `fetchPage` and nothing else.
 */
const ENDPOINT = "https://graphql.anilist.co";
const PER_PAGE = 50; // AniList's maximum

export interface Anime {
  id: number;
  title: string;
  cover: string;
  /** Average colour of the cover, shown while the picture loads. */
  color: string | null;
  year: number | null;
}

export interface CatalogPage {
  anime: Anime[];
  hasMore: boolean;
}

interface Filter {
  genre_in?: string[];
  tag_in?: string[];
  /** AniList dates are numbers like 20001231. */
  startDate_lesser?: number;
}

export const CATEGORIES = [
  { id: "popular", name: "Popular", filter: {} },
  { id: "shonen", name: "Shonen", filter: { tag_in: ["Shounen"] } },
  { id: "action", name: "Action", filter: { genre_in: ["Action"] } },
  { id: "fantasy", name: "Fantasy", filter: { genre_in: ["Fantasy"] } },
  { id: "isekai", name: "Isekai", filter: { tag_in: ["Isekai"] } },
  { id: "mecha", name: "Mecha", filter: { genre_in: ["Mecha"] } },
  { id: "swords", name: "Swords", filter: { tag_in: ["Swordplay"] } },
  { id: "mind-games", name: "Mind games", filter: { genre_in: ["Psychological"] } },
  { id: "sci-fi", name: "Sci-fi", filter: { genre_in: ["Sci-Fi"] } },
  { id: "horror", name: "Horror", filter: { genre_in: ["Horror"] } },
  { id: "sports", name: "Sports", filter: { genre_in: ["Sports"] } },
  { id: "romance", name: "Romance", filter: { genre_in: ["Romance"] } },
  { id: "slice-of-life", name: "Slice of life", filter: { genre_in: ["Slice of Life"] } },
  { id: "comedy", name: "Comedy", filter: { genre_in: ["Comedy"] } },
  { id: "classics", name: "Before 2000", filter: { startDate_lesser: 20000101 } },
] as const satisfies readonly { id: string; name: string; filter: Filter }[];

export type CategoryId = (typeof CATEGORIES)[number]["id"];
export type Query = { category: CategoryId } | { search: string };

const QUERY = `query ($page: Int, $perPage: Int, $sort: [MediaSort], $search: String, $genre_in: [String], $tag_in: [String], $startDate_lesser: FuzzyDateInt) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage }
    media(type: ANIME, isAdult: false, format_in: [TV, TV_SHORT, MOVIE, OVA, ONA], sort: $sort, search: $search, genre_in: $genre_in, tag_in: $tag_in, startDate_lesser: $startDate_lesser) {
      id
      title { english romaji }
      coverImage { large color }
      startDate { year }
    }
  }
}`;

interface AniListMedia {
  id: number;
  title: { english: string | null; romaji: string | null };
  coverImage: { large: string; color: string | null };
  startDate: { year: number | null };
}

interface AniListResponse {
  data: { Page: { pageInfo: { hasNextPage: boolean }; media: AniListMedia[] } } | null;
  errors?: { message: string }[];
}

export class CatalogBusyError extends Error {
  constructor(readonly retryAfterSeconds: number) {
    super("The catalog is busy");
  }
}

/** AniList lists every season separately, but people grade the show. */
const LATER_SEASON =
  /\b(?:season|part|cour)\s*(?:[2-9]|1\d)\b|\b(?:[2-9]|1\d)(?:nd|rd|th) (?:season|part|cour)\b|\b(?:second|third|fourth|final) season\b|\s(?:II|III|IV)$|(?<!No\.)\s[2-6]$/i;

export const isLaterSeason = (title: string): boolean => LATER_SEASON.test(title);

export function toVariables(query: Query, page: number): Record<string, unknown> {
  const base = { page, perPage: PER_PAGE };
  if ("search" in query) {
    return { ...base, search: query.search, sort: ["SEARCH_MATCH", "POPULARITY_DESC"] };
  }
  const category = CATEGORIES.find((c) => c.id === query.category);
  return { ...base, sort: ["POPULARITY_DESC"], ...category?.filter };
}

const toAnime = (media: AniListMedia): Anime => ({
  id: media.id,
  title: media.title.english ?? media.title.romaji ?? "Untitled",
  cover: media.coverImage.large,
  color: media.coverImage.color,
  year: media.startDate.year,
});

export async function fetchPage(query: Query, page: number, signal?: AbortSignal): Promise<CatalogPage> {
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: QUERY, variables: toVariables(query, page) }),
    signal: signal ?? null,
  });
  if (response.status === 429) {
    throw new CatalogBusyError(Number(response.headers.get("Retry-After")) || 60);
  }
  const body = (await response.json()) as AniListResponse;
  if (!response.ok || !body.data) {
    throw new Error(body.errors?.[0]?.message ?? `The catalog answered ${response.status}`);
  }

  const all = body.data.Page.media.map(toAnime);
  return {
    // Someone who searches for a season by name should still find it.
    anime: "search" in query ? all : all.filter((anime) => !isLaterSeason(anime.title)),
    hasMore: body.data.Page.pageInfo.hasNextPage,
  };
}
