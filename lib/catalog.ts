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
  /** AniList knows an anime that comes before this one. */
  isSequel: boolean;
}

/** A category's first pages, saved in data/catalog.json by `npm run catalog`. */
export interface SavedCategory {
  anime: Anime[];
  /** The last page that's in here. */
  page: number;
  hasMore: boolean;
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
      relations { edges { relationType(version: 2) node { type } } }
    }
  }
}`;

interface AniListMedia {
  id: number;
  title: { english: string | null; romaji: string | null };
  coverImage: { large: string; color: string | null };
  startDate: { year: number | null };
  relations: { edges: { relationType: string; node: { type: string } }[] };
}

interface AniListResponse {
  data: { Page: { pageInfo: { hasNextPage: boolean }; media: AniListMedia[] } } | null;
  errors?: { message: string }[];
}

export class CatalogBusyError extends Error {
  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super("The catalog is busy");
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const LATER_SEASON =
  /\b(?:season|part|cour)\s*(?:[2-9]|1\d)\b|\b(?:[2-9]|1\d)(?:nd|rd|th) (?:season|part|cour)\b|\b(?:second|third|fourth|final) season\b|\s(?:II|III|IV|V)$|(?<!No\.)\s[2-6]$/i;

export const isLaterSeason = (title: string): boolean => LATER_SEASON.test(title);

const words = (title: string): string[] => title.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

const startsWith = (title: string, start: string): boolean => {
  const all = words(title);
  const first = words(start);
  return first.length > 0 && first.every((word, i) => all[i] === word);
};

/**
 * Adds a page to what's already loaded. AniList lists every season separately,
 * but people grade the show, so a category hides a sequel when the show it
 * continues is there too: "Dr. STONE New World" goes, "Monster Musume" stays
 * even with "Monster" on the page. A search shows everything.
 */
export function addPage(loaded: Anime[], next: Anime[], query: Query): Anime[] {
  const known = new Set(loaded.map((a) => a.id));
  const all = [...loaded, ...next.filter((a) => !known.has(a.id))];
  if ("search" in query) return all;
  return all.filter(
    (anime) =>
      !isLaterSeason(anime.title) &&
      !(anime.isSequel && all.some((other) => other !== anime && !other.isSequel && startsWith(anime.title, other.title))),
  );
}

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
  isSequel: media.relations.edges.some((e) => e.relationType === "PREQUEL" && e.node.type === "ANIME"),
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

  return { anime: body.data.Page.media.map(toAnime), hasMore: body.data.Page.pageInfo.hasNextPage };
}
