/** The manga in the catalog. It's the same catalog as for anime (lib/catalog.ts), asked for the other kind of thing it has. */
import { type Anime, ask, type CatalogPage, combine, type Filter, toTitle, toPlainText } from "./catalog.ts";

type MangaFilter = Omit<Filter, "status"> & { status?: "RELEASING" | "FINISHED" };

export const MANGA_CATEGORIES = [
  { id: "popular", name: "Popular", filter: {} },
  { id: "running", name: "Still coming out", filter: { status: "RELEASING" } },
  { id: "finished", name: "Finished", filter: { status: "FINISHED" } },
  { id: "shonen", name: "Shonen", filter: { tag_in: ["Shounen"] } },
  { id: "seinen", name: "Seinen", filter: { tag_in: ["Seinen"] } },
  { id: "shojo", name: "Shojo", filter: { tag_in: ["Shoujo"] } },
  { id: "action", name: "Action", filter: { genre_in: ["Action"] } },
  { id: "fantasy", name: "Fantasy", filter: { genre_in: ["Fantasy"] } },
  { id: "mind-games", name: "Psychological", filter: { genre_in: ["Psychological"] } },
  { id: "horror", name: "Horror", filter: { genre_in: ["Horror"] } },
  { id: "sci-fi", name: "Sci-fi", filter: { genre_in: ["Sci-Fi"] } },
  { id: "sports", name: "Sports", filter: { genre_in: ["Sports"] } },
  { id: "romance", name: "Romance", filter: { genre_in: ["Romance"] } },
  { id: "slice-of-life", name: "Slice of life", filter: { genre_in: ["Slice of Life"] } },
  { id: "comedy", name: "Comedy", filter: { genre_in: ["Comedy"] } },
  { id: "classics", name: "Before 2000", filter: { startDate_lesser: 20000101 } },
] as const satisfies readonly { id: string; name: string; filter: MangaFilter }[];

export type MangaCategoryId = (typeof MANGA_CATEGORIES)[number]["id"];
/** Nobody makes a manga for two of these, or has it finished while it's still coming out. So picking one drops the other. */
export const ONE_OF: readonly (readonly MangaCategoryId[])[] = [["shonen", "seinen", "shojo"], ["running", "finished"]];
/** A category, what's in every one of these, or a search. */
export type MangaQuery = { manga: MangaCategoryId | MangaCategoryId[] } | { manga: "search"; text: string };

const PER_PAGE = 50;
/** Not the novels, which the catalog counts as manga. */
const SHOWN = ["MANGA", "ONE_SHOT"];

const FIELDS = "id format status title { english romaji } coverImage { large color } startDate { year month day }";
const QUERY = `query ($page: Int, $perPage: Int, $sort: [MediaSort], $format_in: [MediaFormat], $search: String, $genre_in: [String], $tag_in: [String], $startDate_lesser: FuzzyDateInt, $status: MediaStatus, $status_not_in: [MediaStatus]) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage }
    media(type: MANGA, isAdult: false, format_in: $format_in, sort: $sort, search: $search, genre_in: $genre_in, tag_in: $tag_in, startDate_lesser: $startDate_lesser, status: $status, status_not_in: $status_not_in) { ${FIELDS} }
  }
}`;

interface MangaMedia {
  id: number;
  format: string | null;
  status: string | null;
  title: { english: string | null; romaji: string | null };
  coverImage: { large: string; color: string | null };
  startDate: { year: number | null };
}

export function toMangaVariables(query: MangaQuery, page: number): Record<string, unknown> {
  const base = { page, perPage: PER_PAGE, format_in: SHOWN, sort: ["POPULARITY_DESC"] };
  if ("text" in query) return { ...base, search: query.text };
  // There's nothing to read yet of what isn't out. A status of its own leaves those out too.
  const asked = [query.manga].flat();
  const filter = combine(MANGA_CATEGORIES.filter(({ id }) => asked.includes(id)).map((one): MangaFilter => one.filter));
  return { ...base, ...(!("status" in filter) && { status_not_in: ["NOT_YET_RELEASED", "CANCELLED"] }), ...filter };
}

const toEntry = (media: MangaMedia): Anime => ({
  id: media.id,
  title: toTitle(media),
  cover: media.coverImage.large,
  color: media.coverImage.color,
  year: media.startDate.year,
  isSequel: false,
});

export async function fetchMangaPage(query: MangaQuery, page: number, signal?: AbortSignal): Promise<CatalogPage> {
  const { Page } = await ask<{ Page: { pageInfo: { hasNextPage: boolean }; media: MangaMedia[] } }>(QUERY, toMangaVariables(query, page), signal);
  return { anime: Page.media.map(toEntry), hasMore: Page.pageInfo.hasNextPage };
}

export interface MangaDetails {
  manga: Anime;
  coverLarge: string;
  banner: string | null;
  genres: string[];
  synopsis: string | null;
  /** "Manga", or what it's called where it comes from. */
  kind: string;
  /** How long it is, like "42 volumes". The catalog only knows that once it's finished. */
  length: string;
  /** How many chapters there are, or null while it isn't finished. */
  chapters: number | null;
  /** Who made it, with what they did when it wasn't one person. */
  by: string | null;
  /** The anime made from it, first one first. */
  anime: { id: number; title: string } | null;
  /** What comes before and after it, and its spinoffs. */
  related: Anime[];
}

interface Linked extends MangaMedia {
  type: string;
  isAdult: boolean;
}

export interface MangaDetailsMedia extends MangaMedia {
  chapters: number | null;
  volumes: number | null;
  countryOfOrigin: string | null;
  description: string | null;
  bannerImage: string | null;
  genres: string[];
  coverImage: MangaMedia["coverImage"] & { extraLarge: string };
  staff: { edges: { role: string; node: { name: { full: string } } }[] };
  relations: { edges: { relationType: string; node: Linked }[] };
}

const KINDS: Record<string, string> = { KR: "Manhwa", CN: "Manhua", TW: "Manhua" };
const RELATED = new Set(["PREQUEL", "SEQUEL", "PARENT", "SIDE_STORY", "SPIN_OFF", "ALTERNATIVE"]);

const count = (many: number, one: string) => `${many} ${one}${many === 1 ? "" : "s"}`;

export function toLength({ status, volumes, chapters }: Pick<MangaDetailsMedia, "status" | "volumes" | "chapters">): string {
  if (status === "NOT_YET_RELEASED") return "Not out yet";
  if (status === "RELEASING") return "Still coming out";
  const long = volumes ? count(volumes, "volume") : chapters ? count(chapters, "chapter") : null;
  if (status === "HIATUS") return "On a break";
  if (status === "CANCELLED") return "Never finished";
  return long ?? "Finished";
}

/** "Hiromu Arakawa", or "Story by Tsugumi Ohba, art by Takeshi Obata". Assistants and translators are left out. */
export function toMakers(edges: MangaDetailsMedia["staff"]["edges"]): string | null {
  const who = (roles: string[]) => [...new Set(edges.filter(({ role }) => roles.includes(role.replace(/\s*\(.*\)$/, ""))).map(({ node }) => node.name.full))].join(" and ");
  const both = who(["Story & Art"]);
  if (both) return both;
  const story = who(["Story", "Original Story", "Original Creator"]);
  const drawn = who(["Art", "Illustration"]);
  if (story && drawn) return story === drawn ? story : `Story by ${story}, art by ${drawn}`;
  return story || drawn || null;
}

export function toMangaDetails(media: MangaDetailsMedia): MangaDetails {
  const linked = media.relations.edges.filter(({ node }) => !node.isAdult);
  const first = linked.filter(({ relationType, node }) => relationType === "ADAPTATION" && node.type === "ANIME").sort((a, b) => (a.node.startDate.year ?? 9999) - (b.node.startDate.year ?? 9999))[0]?.node;
  return {
    manga: toEntry(media),
    coverLarge: media.coverImage.extraLarge,
    banner: media.bannerImage,
    genres: media.genres,
    synopsis: toPlainText(media.description ?? "") || null,
    kind: media.format === "ONE_SHOT" ? "One-shot" : KINDS[media.countryOfOrigin ?? ""] ?? "Manga",
    length: toLength(media),
    chapters: media.chapters,
    by: toMakers(media.staff.edges),
    anime: first ? { id: first.id, title: toTitle(first) } : null,
    related: linked.filter(({ relationType, node }) => RELATED.has(relationType) && node.type === "MANGA" && SHOWN.includes(node.format ?? "")).map(({ node }) => toEntry(node)),
  };
}

export async function fetchMangaDetails(id: number, signal?: AbortSignal): Promise<MangaDetails> {
  const { Media } = await ask<{ Media: MangaDetailsMedia }>(
    `query ($id: Int) { Media(id: $id, type: MANGA, isAdult: false) {
      id format status title { english romaji } coverImage { large extraLarge color } startDate { year }
      chapters volumes countryOfOrigin description(asHtml: false) bannerImage genres
      staff(sort: [RELEVANCE], perPage: 8) { edges { role node { name { full } } } }
      relations { edges { relationType(version: 2) node { type isAdult ${FIELDS} } } }
    } }`,
    { id },
    signal,
  );
  return toMangaDetails(Media);
}
