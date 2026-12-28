import type { Cover, ShowFacts, Whole } from "./board";
import { ask, hasWords, isRelated, startsWith, toFormat, toTitle, whenFree, withoutSeason } from "./catalog";
import type { SeasonedShow } from "./seasons";

/** One anime that counts toward a franchise. */
export interface Part {
  id: number;
  title: string;
  year: number | null;
  format: string | null;
  cover: Cover;
}

export interface Franchise {
  label: string;
  /** Oldest first. */
  parts: Part[];
}

export interface FranchiseEntry {
  id: number;
  type: string;
  format: string | null;
  isAdult: boolean;
  title: { english: string | null; romaji: string | null };
  startDate: { year: number | null };
  coverImage: { large: string; extraLarge: string; color: string | null };
}

export interface LinkedEntry extends FranchiseEntry {
  relations: { edges: { relationType: string; node: FranchiseEntry }[] };
}

const ROUNDS = 5;
const PER_ROUND = 50; // AniList's maximum

const FIELDS = "id type format isAdult title { english romaji } startDate { year } coverImage { large extraLarge color }";

/** "Code Geass: Lelouch of the Rebellion" => "Code Geass" */
const shorten = (title: string): string =>
  withoutSeason(title.split(/:\s|\s[-–—]\s?|\s\(|\//)[0] ?? title).trim() || title;

/**
 * The name of a franchise: the shortest title that its shows build on, or the name of a series it's linked to that's
 * further on in its title, like in "Road to Ninja: Naruto the Movie", or the start of this show's own.
 */
export function nameFranchise(title: string, others: string[], linked: string[] = []): string {
  const byLength = (a: string, b: string) => a.length - b.length;
  const base = others.filter((other) => startsWith(title, other)).sort(byLength)[0];
  if (base) return shorten(base);
  const inside = linked.map(shorten).filter((name) => hasWords(title, name)).sort(byLength)[0];
  return inside && !startsWith(title, inside) ? inside : shorten(title);
}

/**
 * Follows AniList's links from one anime. Everything linked to it counts, and so does what
 * those continue into. Further out, only anime with the franchise's name do, because a
 * crossover links to the other franchise as well. AniList also has a link that says no more
 * than "other", like the one from Yu-Gi-Oh! 5D's to ZEXAL. That needs the name too, and it has
 * to be a series or a film, because trailers and promos are linked the same way.
 * Films that tell the story again, like Evangelion's, come with the films after them, and with the series.
 * A film with the name further on in its title counts, but nothing is followed from there: it can be a crossover.
 */
export function gather(id: number, asked: Map<number, LinkedEntry>): { label: string; found: FranchiseEntry[]; unasked: number[] } {
  const start = asked.get(id);
  if (!start) return { label: "", found: [], unasked: [id] };

  const series = start.relations.edges.filter(({ relationType, node }) => node.type === "ANIME" && node.format === "TV" && isRelated(relationType, node)).map(({ node }) => toTitle(node));
  const label = nameFranchise(toTitle(start), [...asked.values()].filter((one) => one !== start).map(toTitle), series);
  const found = new Map<number, FranchiseEntry>([[id, start]]);
  const unasked: number[] = [];
  const queue = [id];
  for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
    const entry = asked.get(at);
    if (!entry) {
      unasked.push(at);
      continue;
    }
    for (const { relationType, node } of entry.relations.edges) {
      if (found.has(node.id) || node.type !== "ANIME" || node.isAdult || !toFormat(node.format)) continue;
      const hasName = startsWith(toTitle(node), label);
      const isMain = node.format === "TV" || node.format === "MOVIE";
      if (!isRelated(relationType, node) && !(relationType === "OTHER" && hasName && isMain)) continue;
      const isRetold = at === id && relationType === "ALTERNATIVE" && (node.format === "MOVIE" || start.format === "MOVIE");
      const goesOn = relationType === "PREQUEL" || relationType === "SEQUEL" || hasName || isRetold;
      const isFilm = node.format === "MOVIE" && hasWords(toTitle(node), label);
      if (!goesOn && !isFilm && at !== id) continue;
      found.set(node.id, node);
      if (goesOn) queue.push(node.id);
    }
  }
  return { label, found: [...found.values()], unasked };
}

const toPart = (entry: FranchiseEntry): Part => {
  const title = toTitle(entry);
  return {
    id: entry.id,
    title,
    year: entry.startDate.year,
    format: toFormat(entry.format),
    cover: { id: entry.id, title, ...entry.coverImage },
  };
};

/**
 * Everything in an anime's franchise, spinoffs included. A big one takes a few questions, and fewer
 * with what's known to go along with an anime, because that's asked in the same one.
 */
export async function fetchFranchise(id: number, signal: AbortSignal, alongWith: (id: number) => number[] = () => []): Promise<Franchise> {
  const asked = new Map<number, LinkedEntry>();
  for (let round = 0; round < ROUNDS; round += 1) {
    const { unasked } = gather(id, asked);
    if (unasked.length === 0) break;
    const ids = [...new Set([...unasked, ...unasked.flatMap(alongWith)])].filter((one) => !asked.has(one));
    const { Page } = await whenFree(
      () => ask<{ Page: { media: LinkedEntry[] } }>(
        `query ($ids: [Int]) { Page(perPage: ${PER_ROUND}) { media(id_in: $ids, type: ANIME) { ${FIELDS} relations { edges { relationType(version: 2) node { ${FIELDS} } } } } } }`,
        { ids: ids.slice(0, PER_ROUND) },
        signal,
      ),
      signal,
    );
    if (Page.media.length === 0) break;
    for (const media of Page.media) asked.set(media.id, media);
  }
  const { label, found } = gather(id, asked);
  return { label, parts: found.map(toPart).sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999)) };
}

/** A special alone doesn't make a franchise. */
export const isFranchise = ({ parts }: Franchise, id: number): boolean =>
  parts.some((part) => part.id !== id && part.format !== "Special");

export const toWhole = ({ label, parts }: Franchise, cover: Cover | null): Whole => ({ label, ids: parts.map(({ id }) => id), cover });

type Related = ShowFacts["related"][number];

/** The order of a page's row: series, then films, then the rest, oldest first. */
const placeOf = ({ format }: Related) => (format === "TV series" ? 0 : format === "Movie" ? 1 : 2);

/**
 * What an anime's page has under "More of it": what's linked to it, and every series and film of its franchise.
 * Another show is there once, however many seasons it has. The seasons of this one are only there when the page
 * has no other place for them.
 */
export function moreOf(id: number, related: Related[], parts: Part[], seasoned: SeasonedShow | undefined, showOf: (id: number) => SeasonedShow | undefined): Related[] {
  const own = showOf(id);
  const more = new Map<number, Related>();
  const add = (one: Related) => {
    const show = showOf(one.id);
    if (one.id === id || (seasoned && show === seasoned)) return;
    const first = show && show !== own ? show.seasons[0]! : null;
    const entry = first ? { id: first.id, title: show!.name, year: first.year, format: one.format, cover: first.cover } : one;
    if (!more.has(entry.id)) more.set(entry.id, entry);
  };
  related.forEach(add);
  for (const { id, title, year, format, cover } of parts) {
    const isOwnSeason = own && showOf(id) === own;
    if (!isOwnSeason && (format === "TV series" || format === "Movie")) add({ id, title, year, format, cover: cover.large });
  }
  return [...more.values()].sort((a, b) => placeOf(a) - placeOf(b) || (a.year ?? 9999) - (b.year ?? 9999));
}
