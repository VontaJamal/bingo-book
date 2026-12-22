import { type AnimeList, type Grade, GRADES, readGrade, RUSHMORE } from "./rankings";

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

/** A show that stands for its whole franchise on Mt. Rushmore. */
export interface Whole {
  /** "Naruto", even when the show is "Naruto: Shippuden". */
  label: string;
  /** Catalog ids of everything that counts. */
  ids: number[];
  cover: Cover | null;
}

export interface Board {
  /** Mt. Rushmore, which has room left until four shows are on it. */
  four: string[];
  grades: Record<string, Grade>;
  /** The grade a show had before its last change, so there's always a way back. */
  was: Record<string, Grade>;
  /** Names on Mt. Rushmore that stand for a franchise. The others are one anime. */
  whole?: Record<string, Whole>;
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

/** `as` says what the show stands for up there: a franchise, or just itself when it's left out. */
export type Drop = { four: number; as?: Whole | null } | { grade: Grade };

/** Where everyone starts who doesn't have a list yet. */
export const EMPTY: Board = { four: [], grades: {}, was: {} };

export const toBoard = (list: AnimeList): Board => ({
  four: list.mt_rushmore,
  grades: Object.fromEntries(
    list.anime.filter((s) => s.grade !== RUSHMORE).map((s) => [s.name, s.grade as Grade]),
  ),
  was: {},
});

/** Changes what a show on Mt. Rushmore stands for. Null means just that anime. */
export function standFor({ whole, ...board }: Board, name: string, as: Whole | null): Board {
  const { [name]: _, ...others } = whole ?? {};
  const next = as && board.four.includes(name) ? { ...others, [name]: as } : others;
  return Object.keys(next).length > 0 ? { ...board, whole: next } : board;
}

/**
 * Moves a show. Dropping on a taken Rushmore spot swaps the two when both are
 * up there, and otherwise sends the show that was there down to S. On an empty
 * spot, it takes the next one. A show can't leave the four except by being swapped.
 */
export function move(board: Board, name: string, to: Drop): Board {
  const from = board.four.indexOf(name);
  if ("grade" in to) {
    const old = board.grades[name];
    if (from >= 0 || old === to.grade) return board;
    // Going back to the grade before settles it, so there's nothing left to go back to.
    const { [name]: before, ...was } = board.was;
    return {
      ...board,
      grades: { ...board.grades, [name]: to.grade },
      was: old && before !== to.grade ? { ...was, [name]: old } : was,
    };
  }
  const replaced = board.four[to.four];
  if (replaced === undefined) {
    if (from >= 0 || board.four.length >= 4) return board;
    const { [name]: _, ...grades } = board.grades;
    return standFor({ ...board, four: [...board.four, name], grades }, name, to.as ?? null);
  }
  if (replaced === name) return board;

  const four = [...board.four];
  four[to.four] = name;
  if (from >= 0) {
    four[from] = replaced;
    return { ...board, four };
  }
  const { [name]: _, ...grades } = board.grades;
  return standFor(standFor({ ...board, four, grades: { ...grades, [replaced]: "S" } }, replaced, null), name, to.as ?? null);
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
 * then keep the list's grade, and shows that left the list are dropped. The names
 * in `added` aren't on the list, so they have no grade until someone gives them one.
 */
export function restore(list: Board, saved: unknown, added: string[] = []): Board {
  const { four: savedFour, grades: savedGrades, was: savedWas, whole: savedWhole } = (saved ?? {}) as Partial<Board>;
  const listed = [...list.four, ...Object.keys(list.grades)];
  const names = new Set([...listed, ...added]);
  const known = [...new Set(Array.isArray(savedFour) ? savedFour : [])].filter((name) => names.has(name)).slice(0, 4);
  const four = known.length >= list.four.length ? known : list.four;

  const grades: Record<string, Grade> = {};
  const was: Record<string, Grade> = {};
  for (const name of names) {
    if (four.includes(name)) continue;
    const listGrade = list.grades[name];
    const grade = readGrade(savedGrades?.[name]);
    if (grade) grades[name] = grade;
    else if (!added.includes(name)) grades[name] = listGrade ?? "S";

    // Grades changed before `was` was kept still differ from the list.
    const before = readGrade(savedWas?.[name] ?? listGrade);
    if (before && grades[name] && before !== grades[name]) was[name] = before;
  }
  return four.reduce((board, name) => {
    const whole = savedWhole?.[name];
    return whole && typeof whole.label === "string" && Array.isArray(whole.ids) ? standFor(board, name, whole) : board;
  }, { four, grades, was } as Board);
}

/**
 * The list's owner signs in for the first time, on a browser where they'd already done something.
 * Grades from there count. Mt. Rushmore stays the list's: picks from the landing page are only seen.
 */
export function joinList(list: Board, here: Board | null): Board {
  if (!here) return list;
  const isDown = ([name]: [string, Grade]) => !list.four.includes(name);
  return {
    four: list.four,
    grades: { ...list.grades, ...Object.fromEntries(Object.entries(here.grades).filter(isDown)) },
    was: { ...list.was, ...Object.fromEntries(Object.entries(here.was ?? {}).filter(isDown)) },
  };
}

export interface Change {
  name: string;
  /** Null when it came off Mt. Rushmore. */
  from: Grade | null;
  /** Null when it went up on Mt. Rushmore. */
  to: Grade | null;
}

/** How a board differs from the list it started from, best show first. */
export function changesSince(list: Board, board: Board): Change[] {
  const listed = [...list.four, ...Object.keys(list.grades)];
  return byRank(board)
    .filter((name) => listed.includes(name) && list.grades[name] !== board.grades[name])
    .map((name) => ({ name, from: list.grades[name] ?? null, to: board.grades[name] ?? null }));
}
