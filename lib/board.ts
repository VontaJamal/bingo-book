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
