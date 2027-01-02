import { isColor } from "./accent";
import { isMusic } from "./music";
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

/** The one anime someone puts above every other. It can be any show they've seen, on Mt. Rushmore or not. */
export interface Favorite {
  /** The show's name on the board. */
  name: string;
  /** What it stands for when that's a whole franchise. While the show is on Mt. Rushmore, what it stands for there counts. */
  whole?: Whole;
  /** Why it's the best, in their own words. */
  why?: string;
}

export interface Board {
  /** Mt. Rushmore, which has room left until four shows are on it. */
  four: string[];
  grades: Record<string, Grade>;
  /** The grade a show had before its last change, so there's always a way back. */
  was: Record<string, Grade>;
  /** Names on Mt. Rushmore that stand for a franchise. The others are one anime. */
  whole?: Record<string, Whole>;
  /** Shows on the list they started from that they took out of their rankings. */
  out?: Record<string, true>;
  favorite?: Favorite;
  /** What plays on their profile: an address `readMusic` knows, the way it's kept. */
  music?: string;
  /** The color they picked for the site's highlights. Without one it's Kageville's red. */
  accent?: string;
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

/** How many shows fit on Mt. Rushmore. */
export const SPOTS = 4;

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
 * spot, it takes the next one. Giving one of the four a grade takes it down.
 */
export function move(before: Board, name: string, to: Drop): Board {
  const board = settle(before, name);
  const from = board.four.indexOf(name);
  if ("grade" in to) {
    if (from >= 0) {
      return standFor({ ...board, four: board.four.filter((one) => one !== name), grades: { ...board.grades, [name]: to.grade } }, name, null);
    }
    const old = board.grades[name];
    if (old === to.grade) return board;
    // Going back to the grade before settles it, so there's nothing left to go back to.
    const { [name]: older, ...was } = board.was;
    return {
      ...board,
      grades: { ...board.grades, [name]: to.grade },
      was: old && older !== to.grade ? { ...was, [name]: old } : was,
    };
  }
  const replaced = board.four[to.four];
  if (replaced === undefined) {
    if (from >= 0 || board.four.length >= SPOTS) return board;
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

export const MOST_WHY = 200;
export const MOST_WHY_LINES = 3;

/** A reason the way it's kept: a line or a few, without the space around them. */
export const toWhy = (typed: string): string =>
  typed.split(/[\n\r\u2028\u2029]/).map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean)
    // Lines after the last one there's room for go on in it.
    .reduce((text, line, i) => (i === 0 ? line : `${text}${i < MOST_WHY_LINES ? "\n" : " "}${line}`), "")
    .slice(0, MOST_WHY).trim();

/** Null leaves them without a favorite. */
export function setFavorite({ favorite: _, ...board }: Board, favorite: Favorite | null): Board {
  return favorite ? { ...board, favorite } : board;
}

/** Null leaves their profile without music. */
export function setMusic({ music: _, ...board }: Board, music: string | null): Board {
  return music ? { ...board, music } : board;
}

/** Null goes back to Kageville's red. */
export function setAccent({ accent: _, ...board }: Board, accent: string | null): Board {
  return accent ? { ...board, accent } : board;
}

/** Takes a show out of the rankings. One from the list has to be remembered, or the list would put it back. */
export function takeOut(board: Board, name: string, isListed: boolean): Board {
  const { [name]: _, ...grades } = board.grades;
  const { [name]: __, ...was } = board.was;
  const kept = board.favorite?.name === name ? setFavorite(board, null) : board;
  const next = standFor({ ...kept, four: board.four.filter((one) => one !== name), grades, was }, name, null);
  return isListed ? { ...next, out: { ...board.out, [name]: true } } : next;
}

/** Takes a show off Mt. Rushmore again, back to the grade it had before, or to none. */
export function takeDown(board: Board, name: string, grade?: Grade): Board {
  if (!board.four.includes(name)) return board;
  return standFor({ ...board, four: board.four.filter((one) => one !== name), grades: grade ? { ...board.grades, [name]: grade } : board.grades }, name, null);
}

/** A show that gets a place isn't out anymore. */
function settle(board: Board, name: string): Board {
  if (!board.out?.[name]) return board;
  const { out: { [name]: _, ...others }, ...rest } = board;
  return Object.keys(others).length > 0 ? { ...rest, out: others } : rest;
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
  const { four: savedFour, grades: savedGrades, was: savedWas, whole: savedWhole, out: savedOut, favorite, music, accent } = (saved ?? {}) as Partial<Board>;
  const listed = [...list.four, ...Object.keys(list.grades)];
  const names = new Set([...listed, ...added]);
  const known = [...new Set(Array.isArray(savedFour) ? savedFour : [])].filter((name) => names.has(name)).slice(0, 4);
  // With fewer than the list has, the missing ones have to be somewhere else, or the save was never about this list.
  const isSettled = list.four.every((name) => known.includes(name) || readGrade(savedGrades?.[name]) || savedOut?.[name]);
  const four = known.length >= list.four.length || isSettled ? known : list.four;

  const grades: Record<string, Grade> = {};
  const was: Record<string, Grade> = {};
  const out: Record<string, true> = {};
  for (const name of names) {
    if (four.includes(name)) continue;
    const listGrade = list.grades[name];
    const grade = readGrade(savedGrades?.[name]);
    if (!grade && savedOut?.[name] && !added.includes(name)) {
      out[name] = true;
      continue;
    }
    if (grade) grades[name] = grade;
    else if (!added.includes(name)) grades[name] = listGrade ?? "S";

    // Grades changed before `was` was kept still differ from the list.
    const before = readGrade(savedWas?.[name] ?? listGrade);
    if (before && grades[name] && before !== grades[name]) was[name] = before;
  }
  const hasFavorite = favorite && names.has(favorite.name) && !out[favorite.name];
  return four.reduce((board, name) => {
    const whole = savedWhole?.[name];
    return whole && typeof whole.label === "string" && Array.isArray(whole.ids) ? standFor(board, name, whole) : board;
  }, { four, grades, was, ...(Object.keys(out).length > 0 && { out }), ...(hasFavorite && { favorite }), ...(isMusic(music) && { music }), ...(isColor(accent) && { accent }) } as Board);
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
    ...(here.favorite && { favorite: here.favorite }),
    ...(here.music && { music: here.music }),
    ...(here.accent && { accent: here.accent }),
  };
}

export interface Change {
  name: string;
  /** Null when it came off Mt. Rushmore. */
  from: Grade | null;
  /** Null when it went up on Mt. Rushmore. */
  to: Grade | "out" | null;
}

/** How a board differs from the list it started from, best show first, then the ones that were taken out. */
export function changesSince(list: Board, board: Board): Change[] {
  const listed = [...list.four, ...Object.keys(list.grades)];
  return [
    ...byRank(board)
      .filter((name) => listed.includes(name) && list.grades[name] !== board.grades[name])
      .map((name) => ({ name, from: list.grades[name] ?? null, to: board.grades[name] ?? null })),
    ...Object.keys(board.out ?? {}).map((name) => ({ name, from: list.grades[name] ?? null, to: "out" as const })),
  ];
}
