import { type Anime, withoutSeason } from "./catalog.ts";
import type { Listed as Watched } from "./watching";

/** One season of a show, as the catalog lists it: with an id, a page and a grade of its own. */
export interface Season extends Anime {
  /** Null while nobody knows. */
  episodes: number | null;
  number: number;
  /** "Season 2", or "Season 4, part 2" when the catalog splits it. */
  label: string;
  /** A name of its own, like "Thousand-Year Blood War" for a season of Bleach. */
  subtitle: string | null;
}

/** A show with every season, oldest first. */
export interface SeasonedShow {
  /** What the whole show is called: "Kuroko's Basketball". */
  name: string;
  seasons: Season[];
}

/** One season in data/seasons.json: id, title, cover, colour, episodes, the day it starts (like 20120408), season and part. */
export type SavedSeason = [id: number, title: string, cover: string, color: string | null, episodes: number | null, starts: number | null, season: number, part: number];

/** Every cover's address starts like this, so it isn't saved each time. */
const COVERS = "https://s4.anilist.co/file/anilistcdn/media/anime/cover/";
export const shortenCover = (cover: string): string => (cover.startsWith(COVERS) ? cover.slice(COVERS.length) : cover);

const NUMBERS: Record<string, number> = { second: 2, third: 3, fourth: 4, fifth: 5, ii: 2, iii: 3, iv: 4, v: 5 };

/** The season a title says it is: 2 for "Black Clover Season 2", "Haikyu!! 2nd Season", "Overlord II" and "Kuroko's Basketball 2". */
export function seasonIn(title: string): number | null {
  const [, after, before, word, last] =
    /\bseason (\d{1,2})\b|\b(\d{1,2})(?:st|nd|rd|th) season\b|\b(second|third|fourth|fifth) season\b|(?<!\b(?:part|cour|no\.?)) (II|III|IV|V|[2-9])$/i.exec(title) ?? [];
  const found = after ?? before ?? word ?? last;
  return found ? (NUMBERS[found.toLowerCase()] ?? Number(found)) : null;
}

interface Numbered {
  /** The season it's part of on TMDB, which puts the parts of a show together but not always under the right number. */
  tmdb: number;
  titles: string[];
}

/** Which season each of these is, oldest first, and which part of it, or 0 for a whole one. */
export function numberSeasons(all: Numbered[]): { season: number; part: number }[] {
  let last = 0;
  const seasons = all.map(({ tmdb, titles }, i) => {
    // A number at the end of the first one's title is part of the show's name, like Lupin III.
    const said = titles.filter((title) => i > 0 || /season/i.test(title)).map(seasonIn).find((one) => one !== null) ?? null;
    last = Math.max(last, said ?? tmdb, 1);
    return last;
  });
  return seasons.map((season, i) => ({
    season,
    part: seasons.filter((one) => one === season).length > 1 ? seasons.slice(0, i + 1).filter((one) => one === season).length : 0,
  }));
}

const plain = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** What a season's title says besides the show's name and which season it is, or null for nothing. */
function subtitleOf(title: string, name: string): string | null {
  const own = plain(title);
  const start = plain(name);
  if (!own.startsWith(start)) return title;
  const rest = own.slice(start.length).replace(/\b(?:the|final|first|second|third|fourth|fifth|season|seasons|part|cour|tv|and|[ivx]+|\d+(?:st|nd|rd|th)?)\b/g, "").trim();
  if (!rest) return null;
  // Its punctuation goes along, except for what joins it to the name.
  return title.toLowerCase().startsWith(name.toLowerCase()) ? title.slice(name.length).replace(/^(?:[\s.:–-]+|season \d+(?::|\b))+|[\s–-]+$/gi, "") : title;
}

export function readShow(saved: SavedSeason[], today: number): SeasonedShow {
  const name = withoutSeason(saved[0]![1]).replace(/ \(TV\)$|:? seasons? \d+(?: ?[&-].*)?$/i, "");
  const seasons = saved.map(([id, title, cover, color, episodes, starts, season, part], i): Season => ({
    id,
    title,
    cover: cover.startsWith("https:") ? cover : COVERS + cover,
    color,
    year: starts === null || starts >= 9999_0000 ? null : Math.floor(starts / 10_000),
    ...((starts === null || starts > today) && { starts: starts ?? 9999_12_31 }),
    isSequel: i > 0,
    episodes,
    number: season,
    label: `Season ${season}${part ? `, part ${part}` : ""}`,
    subtitle: subtitleOf(title, name),
  }));
  return { name, seasons };
}

/** The anime by itself, as the watch list keeps it. */
export const toAnime = ({ episodes: _, number: __, label: ___, subtitle: ____, ...anime }: Season): Anime => anime;

/**
 * The seasons someone can count through: the ones that are out, from the first, up to one nobody knows the length of.
 * When a season is missing from the list, everything after it would be counted wrong, so that isn't in here.
 */
function counted({ seasons }: SeasonedShow): Season[] {
  const gap = seasons.findIndex(({ number }, i) => number > (seasons[i - 1]?.number ?? 0) + 1);
  const out = (gap < 0 ? seasons : seasons.slice(0, gap)).filter(({ starts }) => starts === undefined);
  const open = out.findIndex(({ episodes }) => !episodes);
  return open < 0 ? out : out.slice(0, open + 1);
}

/** An episode of one season. */
export interface Spot {
  season: Season;
  episode: number;
}

/** Which episode of the whole show it is, or null when that can't be counted. */
export function countThrough(show: SeasonedShow, id: number, episode: number): number | null {
  const all = counted(show);
  const at = all.findIndex((one) => one.id === id);
  return at < 0 ? null : all.slice(0, at).reduce((sum, { episodes }) => sum + (episodes ?? 0), episode);
}

/** The first episode of the season after this one, when it's out. */
export function firstAfter(show: SeasonedShow, id: number): Spot | null {
  const all = counted(show);
  const at = all.findIndex((one) => one.id === id);
  const season = at < 0 ? undefined : all[at + 1];
  return season ? { season, episode: 1 } : null;
}

/**
 * Where an episode is that a season doesn't have, counted from the start of the show, the way some streaming services
 * do: 26 is the first of season 2 when season 1 has 25. Past the end, it's the last one there is.
 */
export function findEpisode(show: SeasonedShow, episode: number): Spot | null {
  let left = episode;
  const all = counted(show);
  for (const season of all) {
    if (!season.episodes || left <= season.episodes) return { season, episode: left };
    if (season === all.at(-1)) return { season, episode: season.episodes };
    left -= season.episodes;
  }
  return null;
}

/** Where someone is in a show: the latest season they've started. */
export function spotIn(show: SeasonedShow, watch: Watched[]): Spot | null {
  for (const season of [...show.seasons].reverse()) {
    const episode = watch.find(({ id }) => id === season.id)?.episode;
    if (episode !== undefined) return { season, episode };
  }
  return null;
}

/** One for each show, where its first one was: the latest season for what they're watching, or the earliest for the rest. */
export function oneEach<One extends { id: number }>(list: One[], showOf: (id: number) => SeasonedShow | undefined, which: "latest" | "earliest"): One[] {
  const best = new Map<number, One>();
  const placeOf = ({ id }: One) => showOf(id)?.seasons.findIndex((season) => season.id === id) ?? 0;
  for (const one of list) {
    const key = showOf(one.id)?.seasons[0]!.id ?? one.id;
    const now = best.get(key);
    if (!now || (which === "latest" ? placeOf(one) > placeOf(now) : placeOf(one) < placeOf(now))) best.set(key, one);
  }
  return [...best.values()];
}

/** The seasons that are out, which are the ones a club can watch. */
export const outIn = ({ seasons }: SeasonedShow): Season[] => seasons.filter(({ starts }) => starts === undefined);

/** How many episodes some seasons have together, or null when that isn't known for all of them. */
export const sumEpisodes = (seasons: Season[]): number | null => seasons.reduce<number | null>((sum, { episodes }) => (sum === null || !episodes ? null : sum + episodes), 0);

/** What a club is watching: "One-Punch Man, Season 2", or "One-Punch Man, every season". A season with a name that's all its own goes by that. */
export function sayPart(show: SeasonedShow, id: number, isWhole: boolean): string {
  if (isWhole) return `${show.name}, every season`;
  const season = show.seasons.find((one) => one.id === id);
  if (!season) return show.name;
  return season.subtitle === season.title ? season.title : `${show.name}, ${season.label}${season.subtitle ? `: ${season.subtitle}` : ""}`;
}
