import { type AnimeList, type Grade, GRADES, RUSHMORE } from "./rankings";

/** A show's cover, as `scripts/find-covers.ts` found it. */
export interface Cover {
  id: number;
  title: string;
  large: string;
  extraLarge: string;
  color: string | null;
}

export interface BoardShow {
  name: string;
  /** What people read: "Naruto", not "Naruto (franchise)". */
  label: string;
  cover: Cover | null;
}

export interface Board {
  four: string[];
  grades: Record<string, Grade>;
}

/** What a show's own page says about it. `npm run shows` writes these. */
export interface ShowFacts {
  year: number | null;
  episodes: number | null;
  format: string | null;
  studio: string | null;
  genres: string[];
  banner: string | null;
  /** Other seasons, films and spin-offs, oldest first. */
  related: { id: number; title: string; year: number | null; format: string | null; cover: string }[];
}

/** "Hunter x Hunter" => "hunter-x-hunter", for the address of a show's page. */
export const toSlug = (name: string): string =>
  name.replace(" (franchise)", "").toLowerCase().replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export type Drop = { four: number } | { grade: Grade };

export const toBoard = (list: AnimeList): Board => ({
  four: list.mt_rushmore,
  grades: Object.fromEntries(
    list.anime.filter((s) => s.grade !== RUSHMORE).map((s) => [s.name, s.grade as Grade]),
  ),
});

/**
 * Moves a show. Dropping on a taken Rushmore spot swaps the two when both are
 * up there, and otherwise sends the show that was there down to S. A show can't
 * leave the four except by being swapped, because there are always four.
 */
export function move(board: Board, name: string, to: Drop): Board {
  const from = board.four.indexOf(name);
  if ("grade" in to) {
    return from >= 0 ? board : { ...board, grades: { ...board.grades, [name]: to.grade } };
  }
  const replaced = board.four[to.four];
  if (replaced === undefined || replaced === name) return board;

  const four = [...board.four];
  four[to.four] = name;
  if (from >= 0) {
    four[from] = replaced;
    return { ...board, four };
  }
  const { [name]: _, ...grades } = board.grades;
  return { four, grades: { ...grades, [replaced]: "S" } };
}

/** Every grade on the scale, best first, with the names that hold it. */
export const toRows = (board: Board): { grade: Grade; names: string[] }[] =>
  GRADES.map((grade) => ({
    grade,
    names: Object.keys(board.grades)
      .filter((name) => board.grades[name] === grade)
      .sort((a, b) => a.localeCompare(b, "en")),
  }));

/** Names from the board, highest first: the four, then every grade in order. */
export const byRank = (board: Board): string[] => [...board.four, ...toRows(board).flatMap(({ names }) => names)];

/**
 * Puts back a board that was saved in the browser. Shows added to the list since
 * then keep the list's grade, and shows that left the list are dropped.
 */
export function restore(list: Board, saved: unknown): Board {
  const { four, grades } = (saved ?? {}) as Partial<Board>;
  const names = new Set([...list.four, ...Object.keys(list.grades)]);
  if (!Array.isArray(four) || new Set(four).size !== 4 || !four.every((name) => names.has(name))) return list;

  const restored: Record<string, Grade> = {};
  for (const name of names) {
    if (four.includes(name)) continue;
    const grade = grades?.[name] ?? list.grades[name] ?? "S";
    restored[name] = GRADES.includes(grade) ? grade : "S";
  }
  return { four, grades: restored };
}
