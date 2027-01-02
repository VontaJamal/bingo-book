import { type Board, EMPTY } from "./board";
import type { Anime } from "./catalog";
import { type Grade, readGrade } from "./rankings";
import { type Show, toLarge } from "./shows";
import { isWatching, type Listed } from "./watching";

/** What someone said they're into. Until they say, it's anime. */
export type Into = "anime" | "manga" | "both";
export const INTO = ["anime", "manga", "both"] as const satisfies readonly Into[];

/** The two sides of the site. */
export type Side = Exclude<Into, "both">;

/** A manga on the reading list. Its `episode` is the last chapter they read, left out until they start. */
export interface Reading extends Listed {
  /** How many chapters there are, once that's known. */
  total?: number;
}

/** Everything about manga, apart from anime: its own Mt. Rushmore, its own grades, and what they've read. */
export interface Shelf extends Pick<Board, "four" | "grades" | "was"> {
  into?: Into;
  /** Manga they've read, oldest pick first. The catalog gives manga and anime the same kind of entry. */
  seen: Anime[];
  /** What they want to read or have started, oldest pick first. Left out by the first version, which had no list. */
  list?: Reading[];
  /** Their four favorites ever, anime and manga together, by name. Only someone who's into both has them. */
  ever?: string[];
  /** The chapter they were on when they last gave or kept a grade, by name, while they're still reading. A club asks again once they're past it. */
  asOf?: Record<string, number>;
}

/** "Chapter 12 of 108", for one they've started. */
export const sayChapter = ({ episode, total }: Reading): string =>
  !episode ? "Not started yet" : total ? `Chapter ${episode} of ${total}` : `Chapter ${episode}`;

/** Puts a manga on the list, or changes how far they are. One that's only wanted has no chapter. */
export function withListed(list: Reading[], manga: Reading): Reading[] {
  const { episode, total, ...rest } = manga;
  const one: Reading = { ...rest, ...(episode !== undefined && { episode }), ...(total && { total }) };
  // One that's started goes to the end, like something new. After that it keeps its place.
  const before = list.find(({ id }) => id === one.id);
  return before && isWatching(before) === isWatching(one) ? list.map((old) => (old === before ? one : old)) : [...list.filter((old) => old !== before), one];
}

export const EMPTY_SHELF: Shelf = { four: [], grades: {}, was: {}, seen: [] };

/** Whether to ask if a grade still fits. They had it at chapter `asOf`, and now they're at the `end` of more, or done with all of it, which takes it off their list and leaves no `chapter`. */
export const isDue = (asOf: number | undefined, chapter: number | undefined, end: number | null): boolean =>
  asOf !== undefined && (end === null ? chapter === undefined : asOf < end && (chapter === undefined || chapter >= end));

/** What a manga is called on its board. */
export const mangaName = (id: number): string => `manga-${id}`;

export const isManga = (name: string): boolean => name.startsWith("manga-");

/** The shows with these names, in that order, each once. One they took out of their rankings isn't there anymore. */
export function showsOf(names: string[] = [], shows: Show[]): Show[] {
  const byName = new Map(shows.map((show) => [show.name, show]));
  return [...new Set(names)].flatMap((name) => byName.get(name) ?? []).slice(0, 4);
}

export const mangaHref = (id: number): string => `/manga/title?id=${id}`;

/** A manga, as a show for the board. */
export const toMangaShow = ({ id, title, cover, color }: Anime): Show => ({
  name: mangaName(id),
  label: title,
  id,
  href: mangaHref(id),
  isFranchise: false,
  includes: [],
  related: [],
  cover: { id, title, large: cover, extraLarge: toLarge(cover), color },
  note: null,
  studio: null,
});

/** The board of a shelf. Only what's on the shelf is on it, and each one once. */
export function boardOf({ four, grades, was, seen }: Shelf): Board {
  const names = new Set(seen.map(({ id }) => mangaName(id)));
  const up = [...new Set(four)].filter((name) => names.has(name)).slice(0, 4);
  const only = (saved: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(saved).flatMap(([name, value]) => {
      const grade = readGrade(value);
      return grade && names.has(name) && !up.includes(name) ? [[name, grade] as [string, Grade]] : [];
    }));
  return { ...EMPTY, four: up, grades: only(grades), was: only(was) };
}
