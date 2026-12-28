import { type Anime, withoutSeason } from "./catalog.ts";

/** One season of a show, as the catalog lists it: with an id, a page and a grade of its own. */
export interface Season extends Anime {
  /** Null while nobody knows. */
  episodes: number | null;
  /** "Season 2", or "Season 4, part 2" when the catalog splits it. */
  label: string;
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

export interface Listed {
  /** The season it's part of on TMDB, which puts the parts of a show together but not always under the right number. */
  tmdb: number;
  titles: string[];
}

/** Which season each of these is, oldest first, and which part of it, or 0 for a whole one. */
export function numberSeasons(all: Listed[]): { season: number; part: number }[] {
  let last = 0;
  const seasons = all.map(({ tmdb, titles }) => {
    const said = titles.map(seasonIn).find((one) => one !== null) ?? null;
    last = Math.max(last, said ?? tmdb, 1);
    return last;
  });
  return seasons.map((season, i) => ({
    season,
    part: seasons.filter((one) => one === season).length > 1 ? seasons.slice(0, i + 1).filter((one) => one === season).length : 0,
  }));
}

export function readShow(saved: SavedSeason[], today: number): SeasonedShow {
  const seasons = saved.map(([id, title, cover, color, episodes, starts, season, part], i): Season => ({
    id,
    title,
    cover: cover.startsWith("https:") ? cover : COVERS + cover,
    color,
    year: starts === null || starts >= 9999_0000 ? null : Math.floor(starts / 10_000),
    ...((starts === null || starts > today) && { starts: starts ?? 9999_12_31 }),
    isSequel: i > 0,
    episodes,
    label: `Season ${season}${part ? `, part ${part}` : ""}`,
  }));
  return { name: withoutSeason(seasons[0]!.title), seasons };
}

/** The anime by itself, as the watch list keeps it. */
export const toAnime = ({ episodes: _, label: __, ...anime }: Season): Anime => anime;

/** The seasons someone can count through: the ones that are out, up to one nobody knows the length of. */
export function counted({ seasons }: SeasonedShow): Season[] {
  const out = seasons.filter(({ starts }) => starts === undefined);
  const open = out.findIndex(({ episodes }) => !episodes);
  return open < 0 ? out : out.slice(0, open + 1);
}

/** How many episodes come before a season. */
export function before(show: SeasonedShow, id: number): number {
  const all = counted(show);
  return all.slice(0, Math.max(0, all.findIndex((one) => one.id === id))).reduce((sum, { episodes }) => sum + (episodes ?? 0), 0);
}

/** How many episodes the whole show has so far, or null while nobody knows. */
export function totalOf(show: SeasonedShow): number | null {
  const all = counted(show);
  return all.some(({ episodes }) => !episodes) ? null : all.reduce((sum, { episodes }) => sum + episodes!, 0);
}

/** Where an episode is, counted from the show's first: 26 is the first of season 2 when season 1 has 25. */
export function placeOf(show: SeasonedShow, episode: number): { season: Season; episode: number } {
  const all = counted(show);
  let left = episode;
  for (const season of all) {
    if (!season.episodes || left <= season.episodes || season === all.at(-1)) return { season, episode: left };
    left -= season.episodes;
  }
  throw new Error("A show without seasons");
}
