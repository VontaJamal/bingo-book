/**
 * The anime catalog. Everything that knows about AniList lives in this file, so
 * changing catalogs means rewriting `fetchPage` and nothing else.
 */
import { decodeHTML } from "entities";
import type { ShowFacts } from "./board";
import { readNames } from "./episode-names.ts";
import { ENERGY, TRANSFORMS } from "./main-character.ts";
import { fetchMangaPage, type MangaQuery } from "./manga.ts";
import { ROW_RANK, ROWS } from "./rows.ts";
import { type Stream, type StreamLink, toStreams } from "./streaming.ts";
import type { Fans, Likeness } from "./suggestions";
import type { Episodes, Release } from "./watching";

const ENDPOINT = "https://graphql.anilist.co";
const PER_PAGE = 50; // AniList's maximum

export interface Anime {
  id: number;
  title: string;
  cover: string;
  /** Average colour of the cover, shown while the picture loads. */
  color: string | null;
  year: number | null;
  /** The day it comes out, as a number like 20270403. Only for one that wasn't out when the catalog answered. */
  starts?: number;
  /** AniList knows an anime that comes before this one. */
  isSequel: boolean;
  /** The categories it's in. Only known for a studio's anime. */
  kinds?: CategoryId[];
}

/** The first pages of a category or of a row in one, saved in data/ by `npm run catalog`. */
export interface SavedCategory {
  anime: Anime[];
  /** The last page that's in here. */
  page: number;
  hasMore: boolean;
}

/** A lot of shows are in more than one row, so each is saved once. */
export interface SavedRows {
  anime: Record<string, Anime>;
  /** By category and row, like "isekai/reborn". */
  rows: Record<string, { ids: number[]; page: number; hasMore: boolean }>;
}

export interface CatalogPage {
  anime: Anime[];
  hasMore: boolean;
}

export interface Filter {
  genre_in?: string[];
  tag_in?: string[];
  /** More than this many percent of voters have to agree with every tag. */
  minimumTagRank?: number;
  /** AniList dates are numbers like 20001231. */
  startDate_lesser?: number;
  status?: "RELEASING";
  id_in?: number[];
  search?: string;
}

const idsOf = (picked: Record<number, string>) => Object.keys(picked).map(Number);

export const CATEGORIES = [
  { id: "popular", name: "Popular", filter: {} },
  { id: "transforms", name: "Transformations", filter: { id_in: idsOf(TRANSFORMS) } },
  { id: "energy", name: "Ki, Chakra & Nen", filter: { id_in: idsOf(ENERGY) } },
  { id: "shonen", name: "Shonen", filter: { tag_in: ["Shounen"] } },
  { id: "action", name: "Action", filter: { genre_in: ["Action"] } },
  { id: "fantasy", name: "Fantasy", filter: { genre_in: ["Fantasy"] } },
  { id: "isekai", name: "Isekai", filter: { tag_in: ["Isekai"], minimumTagRank: 69 } },
  { id: "mecha", name: "Mecha", filter: { genre_in: ["Mecha"] } },
  { id: "swords", name: "Swords", filter: { tag_in: ["Swordplay"], minimumTagRank: 79 } },
  { id: "mind-games", name: "Psychological", filter: { genre_in: ["Psychological"] } },
  { id: "sci-fi", name: "Sci-fi", filter: { genre_in: ["Sci-Fi"] } },
  { id: "horror", name: "Horror", filter: { genre_in: ["Horror"] } },
  { id: "sports", name: "Sports", filter: { genre_in: ["Sports"] } },
  { id: "romance", name: "Romance", filter: { genre_in: ["Romance"] } },
  { id: "slice-of-life", name: "Slice of life", filter: { genre_in: ["Slice of Life"] } },
  { id: "comedy", name: "Comedy", filter: { genre_in: ["Comedy"] } },
  { id: "classics", name: "Before 2000", filter: { startDate_lesser: 20000101 } },
] as const satisfies readonly { id: string; name: string; filter: Filter }[];

/** Shows that belong in a category even though too few voters say so. */
export const ALSO: Partial<Record<string, number[]>> = {
  // Black Clover, Akame ga Kill!, Inuyasha and Fate/stay night: Unlimited Blade Works
  swords: [97940, 20613, 249, 19603],
  // Mobile Fighter G Gundam
  mecha: [96],
};

/** What leads a category and its rows. Everything else is most popular first. */
const FIRST: Partial<Record<string, number>> = {
  // Dragon Ball Z, the pioneer of both
  transforms: 813,
  energy: 813,
  // Mobile Fighter G Gundam
  mecha: 96,
};

/** Shows the voters put in a category where most fans wouldn't look for them. */
export const NOT: Partial<Record<string, number[]>> = {
  // Re:CREATORS, Miss Kobayashi's Dragon Maid and BOFURI
  isekai: [97980, 21776, 106479],
  // Tales of Wedding Rings, The Most Heretical Last Boss Queen, Alderamin on the Sky, Absolute Duo,
  // Agents of the Four Seasons, Magical Girl Raising Project, Valkyrie Drive, The Slayers, New Panty & Stocking
  // and The Eminence in Shadow
  swords: [160389, 156040, 21410, 20785, 190143, 21340, 21116, 534, 151799, 130298],
  // Kaguya-sama, Call of the Night, Mob Psycho 100, To Your Eternity, Arifureta, The Garden of Words, Maquia,
  // DARLING in the FRANXX, Cyberpunk: Edgerunners and BEASTARS
  "mind-games": [101921, 141391, 21507, 114535, 100668, 16782, 99457, 99423, 120377, 107660],
};

/** For finding something to watch. This changes every week, so it isn't saved with the site. */
export const NEW_CATEGORIES = [
  { id: "airing", name: "Airing now", filter: { status: "RELEASING" } },
] as const satisfies readonly { id: string; name: string; filter: Filter }[];

const ALL_CATEGORIES = [...NEW_CATEGORIES, ...CATEGORIES];
export type CategoryId = (typeof ALL_CATEGORIES)[number]["id"];
/** A category, a type of show inside one, what's in every one of these categories, or a search. */
export type Query = { category: CategoryId; row?: string } | { all: CategoryId[] } | { search: string } | { studio: string } | MangaQuery;

/** There's nothing to watch of these yet. The ones that will come are in a row of their own. */
const NOT_OUT = ["NOT_YET_RELEASED", "CANCELLED"];

/** Everything but music videos and specials. */
const SHOWN = ["TV", "TV_SHORT", "MOVIE", "OVA", "ONA"];

const pageQuery = (more = "") => `query ($page: Int, $perPage: Int, $sort: [MediaSort], $format_in: [MediaFormat], $search: String, $genre_in: [String], $tag_in: [String], $minimumTagRank: Int, $id_in: [Int], $id_not_in: [Int], $startDate_lesser: FuzzyDateInt, $status: MediaStatus, $status_not_in: [MediaStatus]) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage }
    media(type: ANIME, isAdult: false, format_in: $format_in, sort: $sort, search: $search, genre_in: $genre_in, tag_in: $tag_in, minimumTagRank: $minimumTagRank, id_in: $id_in, id_not_in: $id_not_in, startDate_lesser: $startDate_lesser, status: $status, status_not_in: $status_not_in) {
      id format status synonyms
      title { english romaji native }
      coverImage { large color }
      startDate { year month day }
      relations { edges { relationType(version: 2) node { type } } }
      ${more}
    }
  }
}`;
const QUERY = pageQuery();

const STUDIO_QUERY = `query ($id: Int, $page: Int) {
  Studio(id: $id) {
    name
    media(isMain: true, sort: [POPULARITY_DESC], page: $page, perPage: ${PER_PAGE}) {
      pageInfo { hasNextPage }
      nodes {
        id type isAdult genres
        tags { name rank }
        title { english romaji }
        coverImage { large color }
        startDate { year month day }
        relations { edges { relationType(version: 2) node { type } } }
      }
    }
  }
}`;

interface AniListMedia {
  id: number;
  /** Null for something announced so early that nobody knows if it's a series or a film. */
  format?: string | null;
  status?: string | null;
  title: { english: string | null; romaji: string | null; native?: string | null };
  synonyms?: string[] | null;
  coverImage: { large: string; color: string | null };
  startDate: { year: number | null; month?: number | null; day?: number | null };
  relations?: { edges: { relationType: string; node: { type: string } }[] };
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
export const withoutSeason = (title: string): string => title.replace(LATER_SEASON, "").trim();

const split = new Map<string, string[]>();
/** The words of a title. Every show on a page is checked against every other, so they're kept. */
function words(title: string): string[] {
  const known = split.get(title);
  if (known) return known;
  // "HUNTER×HUNTER" is "Hunter x Hunter", and "Ushio & Tora" is "Ushio and Tora".
  const found = title.toLowerCase().replaceAll("×", " x ").replaceAll("&", " and ").match(/[\p{L}\p{N}]+/gu) ?? [];
  split.set(title, found);
  return found;
}

export const startsWith = (title: string, start: string): boolean => {
  const all = words(title);
  const first = words(start);
  return first.length > 0 && first.every((word, i) => all[i] === word);
};

/** Whether a name is anywhere in a title, as whole words. */
export const hasWords = (title: string, name: string): boolean => {
  const all = words(title);
  const wanted = words(name);
  return wanted.length > 0 && all.some((_, start) => wanted.every((word, i) => all[start + i] === word));
};

/**
 * Whether an anime has a show's title in its own: "Super Dragon Ball Heroes" does, for
 * "Dragon Ball". So does "Monster Musume" for "Monster", so this is for suggestions, where
 * missing one is better than suggesting a show they know.
 */
export const sharesTitle = (anime: Anime, show: { label: string }): boolean => hasWords(anime.title, show.label);

/**
 * Whether an anime is another season, film or remake of a show. "Fullmetal Alchemist" and
 * "Fullmetal Alchemist: Brotherhood" are linked too, but people grade those apart.
 */
export const isPartOf = (anime: Anime, show: { label: string; related: number[] }): boolean =>
  startsWith(anime.title, show.label) &&
  (anime.isSequel ||
    isLaterSeason(anime.title) ||
    show.related.includes(anime.id) ||
    anime.title.toLowerCase().startsWith(`${show.label.toLowerCase()}:`));

/** The name of a whole show: "Black Clover" for "Black Clover Season 2". */
function showName(title: string): string {
  const season = LATER_SEASON.exec(title);
  return (season && title.slice(0, season.index).replace(/[\s:–-]+(?:the)?\s*$/i, "")) || title;
}

/** Whether hiding one anime hides another: the show it belongs to, and that show's other seasons and films. */
export function isHiddenWith(anime: Anime, hidden: Anime): boolean {
  const label = showName(hidden.title);
  return anime.id === hidden.id || anime.title.toLowerCase() === label.toLowerCase() || isPartOf(anime, { label, related: [] });
}

/**
 * Adds a page to what's already loaded. AniList lists every season separately,
 * but people grade the show, so a category hides a sequel when the show it
 * continues is there too: "Dr. STONE New World" goes, "Monster Musume" stays
 * even with "Monster" on the page. A search shows everything, and so do new
 * shows, because there a new season is news. What was picked by hand stays too.
 */
export function addPage(loaded: Anime[], next: Anime[], query: Query): Anime[] {
  const known = new Set(loaded.map((a) => a.id));
  const all = [...loaded, ...next.filter((a) => !known.has(a.id))];
  if ("search" in query || "manga" in query) return all;
  if (!("studio" in query)) {
    const categories = categoriesOf(query);
    const first = categories.map((id) => FIRST[id]);
    all.sort((a, b) => Number(first.includes(b.id)) - Number(first.includes(a.id)));
    const isPicked = categories.includes("transforms") || categories.includes("energy");
    if (isPicked || ("category" in query && rowOf(query)?.hasAll) || NEW_CATEGORIES.some(({ id }) => categories.includes(id))) return all;
  }
  return all.filter(
    (anime) =>
      !isLaterSeason(anime.title) &&
      !(anime.isSequel && all.some((other) => other !== anime && !other.isSequel && startsWith(anime.title, other.title))),
  );
}

const categoriesOf = (query: { category: CategoryId } | { all: CategoryId[] }): CategoryId[] => ("all" in query ? query.all : [query.category]);

/**
 * One filter for what fits all of these. AniList looks for every genre and every tag, but only takes one rank for all
 * tags, so this has the lowest.
 */
export function combine<F extends Omit<Filter, "status">>(filters: readonly F[]): F {
  const genres = filters.flatMap(({ genre_in }) => genre_in ?? []);
  const tagged = filters.filter(({ tag_in }) => tag_in);
  const ids = filters.flatMap(({ id_in }) => (id_in ? [id_in] : []));
  const { minimumTagRank: _, ...rest } = Object.assign({}, ...filters) as F;
  const rank = Math.min(...tagged.map(({ minimumTagRank }) => minimumTagRank ?? TAG_COUNTS_ABOVE));
  return {
    ...rest,
    ...(genres.length > 0 && { genre_in: genres }),
    ...(tagged.length > 0 && { tag_in: tagged.flatMap(({ tag_in }) => tag_in ?? []) }),
    ...(tagged.length > 0 && rank !== TAG_COUNTS_ABOVE && { minimumTagRank: rank }),
    ...(ids.length > 0 && { id_in: ids.reduce((both, more) => both.filter((id) => more.includes(id))) }),
  } as F;
}

const filterOf = (categories: readonly CategoryId[]) => {
  const without = categories.flatMap((id) => NOT[id] ?? []);
  return {
    ...combine(categories.map((id): Filter => ALL_CATEGORIES.find((one) => one.id === id)?.filter ?? {})),
    ...(without.length > 0 && { id_not_in: without }),
  };
};

const rowOf = (query: { category: CategoryId; row?: string }) => ROWS[query.category]?.find(({ id }) => id === query.row);

export function toVariables(query: Exclude<Query, { studio: string } | MangaQuery>, page: number): Record<string, unknown> {
  const base = { page, perPage: PER_PAGE };
  if ("search" in query) {
    return { ...base, search: query.search, sort: ["POPULARITY_DESC"] };
  }
  const filter: Filter = filterOf(categoriesOf(query));
  const row = "category" in query ? rowOf(query)?.filter : undefined;
  const both = row && {
    ...row,
    // AniList looks for anime that has every genre and every tag.
    ...((filter.genre_in ?? row.genre_in) && { genre_in: [...(filter.genre_in ?? []), ...(row.genre_in ?? [])] }),
    ...((filter.tag_in ?? row.tag_in) && { tag_in: [...(filter.tag_in ?? []), ...(row.tag_in ?? [])], minimumTagRank: ROW_RANK }),
  };
  return { ...base, sort: ["POPULARITY_DESC"], format_in: SHOWN, status_not_in: NOT_OUT, ...filter, ...both };
}

export const toTitle = ({ title }: Pick<AniListMedia, "title">): string =>
  decodeHTML(title.english ?? title.romaji ?? "Untitled");

/** The day a show comes out, as a number like 20270403. Without a day or a month it's the last one it could be, because the rest isn't settled. */
const toStart = ({ year, month, day }: AniListMedia["startDate"]): number => (year ?? 9999) * 10_000 + (month ?? 12) * 100 + (day ?? 31);

const otherNames = new Map<number, string[]>();
/** What else an anime is called, like its Japanese title, for the ones AniList has said that about. */
export const namesOf = (id: number): string[] => otherNames.get(id) ?? [];

const toAnime = (media: AniListMedia): Anime => ({
  id: media.id,
  title: toTitle(media),
  cover: media.coverImage.large,
  color: media.coverImage.color,
  year: media.startDate.year,
  isSequel: (media.relations?.edges ?? []).some((e) => e.relationType === "PREQUEL" && e.node.type === "ANIME"),
  ...(media.status === "NOT_YET_RELEASED" && { starts: toStart(media.startDate) }),
});

export async function ask<Data>(query: string, variables: Record<string, unknown>, signal?: AbortSignal): Promise<Data> {
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
    signal: signal ?? null,
  });
  if (response.status === 429) {
    throw new CatalogBusyError(Number(response.headers.get("Retry-After")) || 60);
  }
  const body = (await response.json()) as { data: Data | null; errors?: { message: string }[] };
  if (!response.ok || !body.data) {
    throw new Error(body.errors?.[0]?.message ?? `The catalog answered ${response.status}`);
  }
  return body.data;
}

const wait = (seconds: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, seconds * 1000);
    signal.addEventListener("abort", () => { clearTimeout(timer); resolve(); });
  });

/** AniList only takes so many requests a minute, so when it's busy, wait and ask again. */
export async function whenFree<T>(request: () => Promise<T>, signal: AbortSignal): Promise<T> {
  for (;;) {
    try {
      return await request();
    } catch (error) {
      if (!(error instanceof CatalogBusyError) || signal.aborted) throw error;
      await wait(error.retryAfterSeconds, signal);
    }
  }
}

/** What AniList does without a `minimumTagRank`. */
const TAG_COUNTS_ABOVE = 17;

interface StudioMedia extends AniListMedia {
  type: string;
  isAdult: boolean;
  genres: string[];
  tags: { name: string; rank: number }[];
}

/** The categories an anime is in, worked out here because AniList can't filter a studio's anime. */
export const kindsOf = ({ id, genres, tags, startDate }: Pick<StudioMedia, "id" | "genres" | "tags" | "startDate">): CategoryId[] =>
  CATEGORIES.filter(({ id: category, filter }: { id: CategoryId; filter: Filter }) => {
    if (ALSO[category]?.includes(id)) return true;
    if (NOT[category]?.includes(id)) return false;
    if (filter.id_in) return filter.id_in.includes(id);
    if (filter.genre_in) return filter.genre_in.some((genre) => genres.includes(genre));
    if (filter.tag_in) return tags.some(({ name, rank }) => rank > (filter.minimumTagRank ?? TAG_COUNTS_ABOVE) && filter.tag_in?.includes(name));
    if (filter.startDate_lesser) return startDate.year !== null && startDate.year * 10_000 < filter.startDate_lesser;
    return false;
  }).map((category) => category.id);

type Kinds = Pick<StudioMedia, "id" | "genres" | "tags" | "startDate">;
const KINDS_FIELDS = "genres tags { name rank }";
/** Whether it's in all of these. AniList already knows which ones are airing. */
const isInAll = (media: Kinds, categories: readonly CategoryId[]): boolean => {
  const kinds = kindsOf(media);
  return categories.every((id) => kinds.includes(id) || NEW_CATEGORIES.some((one) => one.id === id));
};

/** What's in every one of these categories, most popular first. Each keeps its own idea of what belongs in it. */
async function fetchAll(categories: CategoryId[], page: number, signal?: AbortSignal): Promise<CatalogPage> {
  type Media = AniListMedia & Kinds & { popularity: number | null };
  const query = pageQuery(`popularity ${KINDS_FIELDS}`);
  const variables = toVariables({ all: categories }, page);
  const find = (more: Record<string, unknown>) => ask<{ Page: { pageInfo: { hasNextPage: boolean }; media: Media[] } }>(query, more, signal);
  const also = page === 1 ? categories.flatMap((id) => ALSO[id] ?? []) : [];
  // The ones too few voters put in a category don't come up by its tags.
  const [found, more] = await Promise.all([
    find(variables),
    also.length > 0 && find({ page, perPage: PER_PAGE, sort: variables.sort, format_in: SHOWN, status_not_in: NOT_OUT, status: variables.status, id_in: also }),
  ]);
  const media = [...found.Page.media, ...(more ? more.Page.media : [])].filter((one) => isInAll(one, categories));
  if (more) media.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
  return { anime: media.map(toAnime), hasMore: found.Page.pageInfo.hasNextPage };
}

export interface Studio {
  id: number;
  name: string;
}

/** Animation studios by name, best match first. */
export async function fetchStudios(search: string, signal?: AbortSignal): Promise<Studio[]> {
  const { Page } = await ask<{ Page: { studios: (Studio & { isAnimationStudio: boolean })[] } }>(
    "query ($search: String) { Page(perPage: 10) { studios(search: $search, sort: [SEARCH_MATCH]) { id name isAnimationStudio } } }",
    { search },
    signal,
  );
  return Page.studios.filter(({ isAnimationStudio }) => isAnimationStudio).map(({ id, name }) => ({ id, name }));
}

export interface StudioCovers {
  name: string;
  /** Of its two most popular anime. */
  covers: string[];
}

/** Animation studios with what they're known for, the ones most people like first. */
export async function fetchFavoriteStudios(page: number, signal?: AbortSignal): Promise<{ studios: StudioCovers[]; hasMore: boolean }> {
  interface Found {
    name: string;
    isAnimationStudio: boolean;
    media: { nodes: { isAdult: boolean; coverImage: { large: string } }[] };
  }
  const { Page } = await ask<{ Page: { pageInfo: { hasNextPage: boolean }; studios: Found[] } }>(
    `query ($page: Int) {
      Page(page: $page, perPage: ${PER_PAGE}) {
        pageInfo { hasNextPage }
        studios(sort: [FAVOURITES_DESC]) {
          name isAnimationStudio
          media(isMain: true, sort: [POPULARITY_DESC], perPage: 2) { nodes { isAdult coverImage { large } } }
        }
      }
    }`,
    { page },
    signal,
  );
  return {
    studios: Page.studios
      .filter(({ isAnimationStudio, media }) => isAnimationStudio && media.nodes.length === 2 && !media.nodes.some(({ isAdult }) => isAdult))
      .map(({ name, media }) => ({ name, covers: media.nodes.map(({ coverImage }) => coverImage.large) })),
    hasMore: Page.pageInfo.hasNextPage,
  };
}

const studioIds = new Map<string, number>();

/** What a studio made, most popular first. The name has to be the studio's whole name. */
async function fetchStudioPage(name: string, page: number, signal?: AbortSignal): Promise<CatalogPage> {
  const key = name.toLowerCase();
  if (!studioIds.has(key)) {
    for (const studio of await fetchStudios(name, signal)) studioIds.set(studio.name.toLowerCase(), studio.id);
  }
  const id = studioIds.get(key);
  if (id === undefined) return { anime: [], hasMore: false };
  const { Studio } = await ask<{ Studio: { media: { pageInfo: { hasNextPage: boolean }; nodes: StudioMedia[] } } }>(STUDIO_QUERY, { id, page }, signal);
  return {
    anime: Studio.media.nodes
      .filter(({ type, isAdult }) => type === "ANIME" && !isAdult)
      .map((media) => ({ ...toAnime(media), kinds: kindsOf(media) })),
    hasMore: Studio.media.pageInfo.hasNextPage,
  };
}

interface AiringMedia {
  id: number;
  status: string | null;
  episodes: number | null;
  nextAiringEpisode: { episode: number; airingAt: number } | null;
  startDate: Pick<Release, "year" | "month" | "day">;
  season: NonNullable<Release["season"]>["name"] | null;
  seasonYear: number | null;
  idMal: number | null;
  streamingEpisodes: { title: string | null }[] | null;
}

const toRelease = ({ startDate: { year, month, day }, season, seasonYear }: Pick<AiringMedia, "startDate" | "season" | "seasonYear">): Release => ({
  year, month, day, season: season && seasonYear !== null ? { name: season, year: seasonYear } : null,
});

export interface Coming {
  anime: Anime;
  release: Release;
}

/** What isn't out yet in a category, or in all of these, most popular first. */
export async function fetchComing(categories: readonly CategoryId[], page: number, signal?: AbortSignal): Promise<{ coming: Coming[]; hasMore: boolean }> {
  type ComingMedia = AniListMedia & Kinds & Pick<AiringMedia, "startDate" | "season" | "seasonYear">;
  const isMany = categories.length > 1;
  const { Page } = await ask<{ Page: { pageInfo: { hasNextPage: boolean }; media: ComingMedia[] } }>(
    `query ($page: Int, $genre_in: [String], $tag_in: [String], $minimumTagRank: Int, $id_in: [Int], $id_not_in: [Int]) {
      Page(page: $page, perPage: ${PER_PAGE}) {
        pageInfo { hasNextPage }
        media(type: ANIME, isAdult: false, status: NOT_YET_RELEASED, sort: [POPULARITY_DESC], id_in: $id_in, genre_in: $genre_in, tag_in: $tag_in, minimumTagRank: $minimumTagRank, id_not_in: $id_not_in) {
          id format status title { english romaji } coverImage { large color } startDate { year month day } season seasonYear ${isMany ? KINDS_FIELDS : ""}
        }
      }
    }`,
    { page, ...filterOf(categories) },
    signal,
  );
  return {
    coming: Page.media
      .filter((media) => (!media.format || SHOWN.includes(media.format)) && (!isMany || isInAll(media, categories)))
      .map((media) => ({ anime: toAnime(media), release: toRelease(media) })),
    hasMore: Page.pageInfo.hasNextPage,
  };
}

/** How many episodes these anime have, when the next one comes, and when the ones that aren't out will be. */
export async function fetchEpisodes(ids: number[], signal?: AbortSignal): Promise<Map<number, Episodes>> {
  const { Page } = await ask<{ Page: { media: AiringMedia[] } }>(
    `query ($ids: [Int]) { Page(perPage: ${PER_PAGE}) { media(id_in: $ids) { id status episodes nextAiringEpisode { episode airingAt } startDate { year month day } season seasonYear idMal streamingEpisodes { title } } } }`,
    { ids: ids.slice(0, PER_PAGE) },
    signal,
  );
  return new Map(Page.media.map(({ id, status, episodes, nextAiringEpisode: next, idMal, streamingEpisodes, ...dates }) => [id, {
    total: episodes,
    next: next && { episode: next.episode, at: new Date(next.airingAt * 1000) },
    coming: status === "NOT_YET_RELEASED" ? toRelease(dates) : null,
    malId: idMal,
    names: readNames((streamingEpisodes ?? []).map(({ title }) => title ?? ""), episodes),
  }]));
}

/** How many titles fit in one question. */
export const MOST_TITLES = 50;
/** Enough letters for all the names of nearly every show. */
const MOST_NAMES = 1000;

/** Only what these are called. */
export async function fetchTitles(ids: number[], signal?: AbortSignal): Promise<Map<number, string>> {
  const { Page } = await ask<{ Page: { media: Pick<AniListMedia, "id" | "title">[] } }>(
    `query ($ids: [Int]) { Page(perPage: ${MOST_TITLES}) { media(id_in: $ids, type: ANIME) { id title { english romaji } } } }`,
    { ids: ids.slice(0, MOST_TITLES) },
    signal,
  );
  return new Map(Page.media.map((media) => [media.id, toTitle(media)]));
}

/** One anime for a club with how many episodes it has, or one manga with how many chapters, and what else it's called. Null when there isn't one, or when it's only for adults. */
export async function fetchForClub(id: number, isManga: boolean, signal?: AbortSignal): Promise<(Pick<Anime, "id" | "title" | "cover" | "color"> & { episodes: number | null; names: string }) | null> {
  const { Page } = await ask<{ Page: { media: (AniListMedia & { episodes?: number | null; chapters?: number | null })[] } }>(
    `query ($ids: [Int]) { Page(perPage: 1) { media(id_in: $ids, ${isManga ? "type: MANGA, format_in: [MANGA, ONE_SHOT]" : "type: ANIME"}, isAdult: false) { id title { english romaji native } synonyms coverImage { large color } startDate { year } ${isManga ? "chapters" : "episodes"} } } }`,
    { ids: [id] },
    signal,
  );
  const [media] = Page.media;
  return media ? { id: media.id, title: toTitle(media), cover: media.coverImage.large, color: media.coverImage.color, episodes: (isManga ? media.chapters : media.episodes) ?? null, names: [media.title.english, media.title.romaji, media.title.native, ...(media.synonyms ?? [])].filter(Boolean).join(" ").slice(0, MOST_NAMES) } : null;
}

/** These anime, most popular first. */
export async function fetchByIds(ids: number[]): Promise<Anime[]> {
  const { Page } = await ask<{ Page: { media: AniListMedia[] } }>(QUERY, { page: 1, perPage: PER_PAGE, sort: ["POPULARITY_DESC"], id_in: ids });
  return Page.media.map(toAnime);
}

export async function fetchPage(query: Query, page: number, signal?: AbortSignal): Promise<CatalogPage> {
  if ("manga" in query) return fetchMangaPage(query, page, signal);
  if ("studio" in query) return fetchStudioPage(query.studio, page, signal);
  if ("all" in query) return fetchAll(query.all, page, signal);
  const { Page } = await ask<{ Page: { pageInfo: { hasNextPage: boolean }; media: AniListMedia[] } }>(
    QUERY,
    toVariables(query, page),
    signal,
  );
  const media = Page.media.filter(({ format }) => !format || SHOWN.includes(format));
  for (const { id, title, synonyms } of media) otherNames.set(id, [title.english, title.romaji, title.native, ...(synonyms ?? [])].filter((name) => !!name) as string[]);
  return { anime: media.map(toAnime), hasMore: Page.pageInfo.hasNextPage };
}

/** One anime with everything its page shows. */
export interface AnimeDetails {
  anime: Anime;
  coverLarge: string;
  facts: ShowFacts;
  synopsis: string | null;
  streams: Stream[] | null;
}

const ABOUT_FIELDS = "status description(asHtml: false) externalLinks { site url notes isDisabled }";

interface AboutMedia {
  status: string | null;
  description: string | null;
  externalLinks: StreamLink[] | null;
}

/** What changes too often to save with the site. */
export interface About {
  synopsis: string | null;
  /** Where to watch it, or null when it isn't out yet. */
  streams: Stream[] | null;
}

const toAbout = ({ status, description, externalLinks }: AboutMedia): About => ({
  synopsis: toPlainText(description ?? "") || null,
  streams: status === "NOT_YET_RELEASED" ? null : toStreams(externalLinks ?? []),
});

/** What `toFacts` reads. */
export const FACTS_FIELDS = `
  id type format status title { english romaji } startDate { year month day } coverImage { large extraLarge color }
  episodes genres bannerImage
  studios(isMain: true) { nodes { name } }
  relations { edges { relationType(version: 2) node { id type format title { english romaji } startDate { year } coverImage { large } } } }`;

export interface CatalogEntry {
  id: number;
  type: string;
  format: string | null;
  title: { english: string | null; romaji: string | null };
  startDate: { year: number | null };
  coverImage: { large: string };
}

export interface CatalogFacts extends CatalogEntry {
  coverImage: { large: string; extraLarge: string; color: string | null };
  episodes: number | null;
  genres: string[];
  bannerImage: string | null;
  studios: { nodes: { name: string }[] };
  relations: { edges: { relationType: string; node: CatalogEntry }[] };
}

const RELATED = new Set(["PREQUEL", "SEQUEL", "PARENT", "SIDE_STORY", "SPIN_OFF", "ALTERNATIVE"]);
/** Recaps are linked like this, in both directions. Only the ones that came out as a film count, not the recap episodes. */
const RECAP = new Set(["SUMMARY", "COMPILATION", "CONTAINS"]);
export const isRelated = (relationType: string, { format }: { format: string | null }): boolean =>
  RELATED.has(relationType) || (RECAP.has(relationType) && (format === "TV" || format === "MOVIE"));

const FORMATS: Record<string, string> = {
  TV: "TV series", TV_SHORT: "TV shorts", MOVIE: "Movie", OVA: "OVA", ONA: "Web series", SPECIAL: "Special",
};
export const toFormat = (format: string | null) => (format ? (FORMATS[format] ?? null) : null);

/** The other seasons, films and spin-offs of an anime. */
export const relationsOf = (media: CatalogFacts): CatalogEntry[] =>
  media.relations.edges
    .filter(({ relationType, node }) => isRelated(relationType, node) && node.type === "ANIME" && toFormat(node.format))
    .map(({ node }) => node);

export const toFacts = (media: CatalogFacts, related = relationsOf(media)): ShowFacts => ({
  year: media.startDate.year,
  episodes: media.episodes,
  format: toFormat(media.format),
  studio: media.studios.nodes[0]?.name ?? null,
  genres: media.genres,
  banner: media.bannerImage,
  related: [...new Map(related.map((entry) => [entry.id, entry])).values()]
    .sort((a, b) => (a.startDate.year ?? 9999) - (b.startDate.year ?? 9999))
    .map((entry) => ({
      id: entry.id,
      title: toTitle(entry),
      year: entry.startDate.year,
      format: toFormat(entry.format),
      cover: entry.coverImage.large,
    })),
});

export async function fetchDetails(id: number, signal?: AbortSignal): Promise<AnimeDetails> {
  const { Media } = await ask<{ Media: CatalogFacts & AboutMedia }>(
    `query ($id: Int) { Media(id: $id, type: ANIME, isAdult: false) { ${FACTS_FIELDS} ${ABOUT_FIELDS} } }`,
    { id },
    signal,
  );
  return {
    anime: toAnime(Media),
    coverLarge: Media.coverImage.extraLarge,
    facts: toFacts(Media),
    ...toAbout(Media),
  };
}

/** The most anime `fetchRecommendations` takes in one question. */
export const MOST_ASKED = 25;

/**
 * What people who liked these also liked, with their votes, by the id it goes with, and what each anime is like.
 * AniList gives 25 at a time, strongest first, but takes a few times 25 in one question.
 */
export async function fetchRecommendations(ids: number[], times25: number, signal?: AbortSignal): Promise<Map<number, Fans>> {
  interface Described {
    popularity: number | null;
    genres: string[] | null;
    tags: { name: string; rank: number }[] | null;
  }
  interface Suggested {
    rating: number;
    mediaRecommendation: (AniListMedia & Described & { type: string; isAdult: boolean; status: string | null }) | null;
  }
  const describe = ({ popularity, genres, tags }: Described): Likeness => ({
    popularity: popularity ?? 0,
    // Everyone agrees on a genre. How many agree on a tag is its rank, in percent.
    traits: new Map([...(tags ?? []).map(({ name, rank }) => [name, rank / 100] as const), ...(genres ?? []).map((genre) => [genre, 1] as const)]),
  });
  const pages = Array.from({ length: times25 }, (_, i) => i + 1);
  const { Page } = await ask<{ Page: { media: ({ id: number } & Described & Record<`page${number}`, { nodes: Suggested[] }>)[] } }>(
    `query ($ids: [Int]) {
      Page(perPage: ${MOST_ASKED}) {
        media(id_in: $ids, type: ANIME) {
          id popularity genres tags { name rank }
          ${pages.map((page) => `page${page}: recommendations(sort: [RATING_DESC], page: ${page}, perPage: 25) { ...suggested }`).join("\n          ")}
        }
      }
    }
    fragment suggested on RecommendationConnection {
      nodes { rating mediaRecommendation { id type isAdult status popularity genres tags { name rank } title { english romaji } coverImage { large color } startDate { year month day } } }
    }`,
    { ids },
    signal,
  );
  return new Map(
    Page.media.map((media) => [
      media.id,
      {
        ...describe(media),
        matches: pages.flatMap((page) => media[`page${page}`]?.nodes ?? []).flatMap(({ rating, mediaRecommendation: one }) =>
          one && one.type === "ANIME" && !one.isAdult && !NOT_OUT.includes(one.status ?? "") ? [{ anime: toAnime(one), votes: rating, ...describe(one) }] : [],
        ),
      },
    ]),
  );
}

/** What a show is about, in plain text, and where to watch it. */
export async function fetchAbout(id: number, signal?: AbortSignal): Promise<About> {
  const { Media } = await ask<{ Media: AboutMedia }>(
    `query ($id: Int) { Media(id: $id, type: ANIME) { ${ABOUT_FIELDS} } }`,
    { id },
    signal,
  );
  return toAbout(Media);
}

/** What a show is, in a few lines. */
export interface Blurb {
  year: number | null;
  format: string | null;
  genres: string[];
  text: string | null;
}

/** Blurbs for many shows or manga at once, whose numbers are never the same, up to a page of them, because AniList only takes so many requests a minute. */
export async function fetchBlurbs(ids: number[]): Promise<Map<number, Blurb>> {
  const { Page } = await ask<{ Page: { media: { id: number; startDate: { year: number | null }; format: string | null; genres: string[]; description: string | null }[] } }>(
    `query ($ids: [Int]) { Page(perPage: ${PER_PAGE}) { media(id_in: $ids) { id startDate { year } format genres description(asHtml: false) } } }`,
    { ids: ids.slice(0, PER_PAGE) },
  );
  return new Map(Page.media.map(({ id, startDate, format, genres, description }) => [id, { year: startDate.year, format: format === "MANGA" ? "Manga" : format === "ONE_SHOT" ? "One-shot" : toFormat(format), genres, text: shorten(toPlainText(description ?? "")) || null }]));
}

/** The start of a text on one line. It stops after a sentence when one ends in the second half, or else after a word. */
export function shorten(text: string, most = 240): string {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= most) return line;
  const start = line.slice(0, most + 1);
  const sentence = /^.*[.!?]["”’)]?(?= )/.exec(start)?.[0] ?? "";
  if (sentence.length >= most / 2) return sentence;
  return `${start.slice(0, most).replace(/[\s,;:.–—-]+\S*$/, "")}…`;
}

/**
 * AniList descriptions are typed by hand, so they mix HTML, HTML codes for letters,
 * AniList's own markup, a source credit and notes. This keeps the story.
 */
export const toPlainText = (description: string): string =>
  decodeHTML(description.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, ""))
    .replace(/<\/?[a-z][^>]*>/gi, "") // tags that were written as codes
    .replace(/~!.*?!~/gs, "") // spoilers
    .replace(/!?\[([^\]]*)\]\(https?:[^)]*\)/g, "$1") // links
    .replace(/(\*\*|__|~~~)(.+?)\1/gs, "$2")
    .replace(/\s*[([]\s*(?:Source|Written by)\b[^)\]]*[)\]][\s\S]*$/i, "")
    .replace(/\n\s*(?:Source|Notes?)\s*:[\s\S]*$/i, "")
    .replace(/\n\s*\*?\s*This includes the following\b[^\n]*:[\s\S]*$/i, "") // a list of special episodes
    .replace(/[\u200b\ufeff]/g, "")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ \n/g, "\n")
    .replace(/\n{2,}/g, "\n\n")
    .trim();
