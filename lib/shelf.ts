import { type Board, EMPTY } from "./board";
import type { Anime } from "./catalog";
import { type Grade, readGrade } from "./rankings";
import { type Show, toLarge } from "./shows";

/** What someone said they're into. Until they say, it's anime. */
export type Into = "anime" | "manga" | "both";
export const INTO = ["anime", "manga", "both"] as const satisfies readonly Into[];

/** The two sides of the site. */
export type Side = Exclude<Into, "both">;

/** Everything about manga, apart from anime: its own Mt. Rushmore, its own grades, and what they've read. */
export interface Shelf extends Pick<Board, "four" | "grades" | "was"> {
  into?: Into;
  /** Manga they've read, oldest pick first. The catalog gives manga and anime the same kind of entry. */
  seen: Anime[];
}

export const EMPTY_SHELF: Shelf = { four: [], grades: {}, was: {}, seen: [] };

/** What a manga is called on its board. */
export const mangaName = (id: number): string => `manga-${id}`;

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
