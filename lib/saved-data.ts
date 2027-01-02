import { isColor } from "./accent";
import { type Board, EMPTY, MOST_WHY, MOST_WHY_LINES } from "./board";
import type { Anime } from "./catalog";
import { isMusic } from "./music";
import { GRADES, readGrade } from "./rankings";
import { INTO, type Shelf } from "./shelf";
import { isWatching, type Listed, MOST_EPISODES } from "./watching";

/** Everything someone keeps. */
export interface Saved {
  board: Board | null;
  /** Anime they've seen, oldest pick first. */
  seen: Anime[];
  /** Anime they want to watch or have started, oldest pick first. */
  watch: Listed[];
  /** Anime they never want to see suggested, oldest pick first. */
  hidden: Anime[];
  /** Everything about manga, and what they're into. Null until there's something. */
  manga: Shelf | null;
}

export const NOTHING: Saved = { board: null, seen: [], watch: [], hidden: [], manga: null };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function isSame(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((one, i) => isSame(one, b[i]));
  if (isObject(a) && isObject(b)) {
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => isSame(a[key], b[key]));
  }
  return (a ?? null) === (b ?? null);
}

type WithId = { id: number };
const isListOfIds = (value: unknown): value is WithId[] =>
  Array.isArray(value) && value.every((one) => isObject(one) && typeof one.id === "number");
const byId = (list: unknown) => Object.fromEntries((isListOfIds(list) ? list : []).map((one) => [`${one.id}`, one]));

/** What's one answer, so two devices never end up with half of each: the reason for one show under the name of another. */
const ONE_ANSWER = new Set(["favorite"]);

/**
 * Brings together two copies that both changed since `base`, the last one they
 * shared. Where they disagree, `mine` wins, except that a change beats a removal,
 * so nothing anyone added gets lost. Without a `base`, everything counts as added.
 */
export function merge<T>(base: T | null, mine: T, theirs: T): T;
export function merge(base: unknown, mine: unknown, theirs: unknown): unknown {
  if (isSame(mine, theirs) || isSame(base, theirs)) return mine;
  if (isSame(base, mine)) return theirs;
  if (isListOfIds(mine) && isListOfIds(theirs)) {
    const merged = merge<Record<string, WithId>>(byId(base), byId(mine), byId(theirs));
    // Number-like keys sort themselves, so the order comes from the lists.
    const order = new Set([...theirs, ...mine].map(({ id }) => `${id}`));
    return [...order].flatMap((id) => merged[id] ?? []);
  }
  if (isObject(mine) && isObject(theirs)) {
    const before = isObject(base) ? base : {};
    const keys = new Set([...Object.keys(theirs), ...Object.keys(mine)]);
    const mergeOne = (key: string) =>
      ONE_ANSWER.has(key) && mine[key] && !isSame(before[key], mine[key]) ? mine[key] : merge(before[key], mine[key], theirs[key]);
    return Object.fromEntries(
      [...keys].map((key) => [key, mergeOne(key)]).filter(([, value]) => value !== undefined),
    );
  }
  const isEmpty = mine == null || (Array.isArray(mine) && mine.length === 0);
  return isEmpty ? theirs : mine;
}

const MOST_ANIME = 20_000;
const isShort = (value: unknown): value is string => typeof value === "string" && value.length <= 500;
const isGrades = (value: unknown) =>
  isObject(value) &&
  Object.keys(value).length <= MOST_ANIME &&
  Object.entries(value).every(([name, grade]) => isShort(name) && (GRADES as readonly unknown[]).includes(grade));

/** Only AniList's pictures: other people's browsers load them on a profile, and any other address could keep track of who looks. */
const isAddress = (value: unknown): value is string => isShort(value) && /^https:\/\/[a-z0-9-]+\.anilist\.co\//.test(value);
const isCover = (value: unknown) =>
  isObject(value) && Number.isSafeInteger(value.id) && isShort(value.title) &&
  isAddress(value.large) && isAddress(value.extraLarge) && (value.color == null || isShort(value.color));

const isWhole = (value: unknown) =>
  isObject(value) && isShort(value.label) &&
  Array.isArray(value.ids) && value.ids.length <= MOST_ANIME && value.ids.every(Number.isSafeInteger) &&
  (value.cover === null || isCover(value.cover));

/** What the shows on Mt. Rushmore stand for. */
const isWholes = (value: unknown) =>
  isObject(value) &&
  Object.keys(value).length <= MOST_ANIME &&
  Object.entries(value).every(([name, whole]) => isShort(name) && isWhole(whole));

/** The reason is on their profile for anyone to read, so it's kept to its size here too. */
const isFavorite = (value: unknown) =>
  isObject(value) && isShort(value.name) &&
  (value.whole === undefined || isWhole(value.whole)) &&
  (value.why === undefined || (typeof value.why === "string" && value.why.length <= MOST_WHY && value.why.split("\n").length <= MOST_WHY_LINES));

/** The shows from the list that someone took out. */
const isOuts = (value: unknown) =>
  isObject(value) &&
  Object.keys(value).length <= MOST_ANIME &&
  Object.entries(value).every(([name, isOut]) => isShort(name) && isOut === true);

/** Brings grades from an older scale up to date. One that was never on any scale stays, so that `isBoard` refuses it. */
function withGradesOfToday(board: unknown): unknown {
  if (!isObject(board)) return board;
  const update = (grades: unknown) =>
    isObject(grades) ? Object.fromEntries(Object.entries(grades).map(([name, grade]) => [name, readGrade(grade) ?? grade])) : grades;
  return { ...board, grades: update(board.grades), ...("was" in board && { was: update(board.was) }) };
}

const isBoard = (value: unknown): value is Board =>
  isObject(value) &&
  Array.isArray(value.four) && value.four.length <= 4 && value.four.every(isShort) &&
  isGrades(value.grades) && isGrades(value.was ?? {}) && isWholes(value.whole ?? {}) && isOuts(value.out ?? {}) &&
  (value.favorite === undefined || isFavorite(value.favorite)) &&
  (value.music === undefined || isMusic(value.music)) &&
  (value.accent === undefined || isColor(value.accent));

/** Other fields are kept as they are, so an entry can grow without changing this. */
const isAnimeList = (value: unknown): value is Anime[] =>
  isListOfIds(value) &&
  value.length <= MOST_ANIME &&
  (value as unknown as Record<string, unknown>[]).every(
    ({ id, title, cover }) => Number.isSafeInteger(id) && isShort(title) && isAddress(cover),
  );

const isWatchList = (value: unknown): value is Listed[] =>
  isAnimeList(value) &&
  (value as Listed[]).every(({ episode }) => episode === undefined || (Number.isSafeInteger(episode) && episode >= 0 && episode <= MOST_EPISODES));

const isChapters = (value: unknown) =>
  isObject(value) && Object.keys(value).length <= MOST_ANIME &&
  Object.entries(value).every(([name, chapter]) => isShort(name) && Number.isSafeInteger(chapter) && (chapter as number) >= 0 && (chapter as number) <= MOST_EPISODES);

const isShelf = (value: unknown): value is Shelf =>
  isObject(value) &&
  (value.into === undefined || (INTO as readonly unknown[]).includes(value.into)) &&
  Array.isArray(value.four) && value.four.length <= 4 && value.four.every(isShort) &&
  isGrades(value.grades) && isGrades(value.was) && isAnimeList(value.seen) && (value.list === undefined || isWatchList(value.list)) &&
  (value.ever === undefined || (Array.isArray(value.ever) && value.ever.length <= 4 && value.ever.every(isShort))) &&
  (value.asOf === undefined || isChapters(value.asOf));

/** Whether a browser sent something about manga. A page that was opened before there was any doesn't know about it, and shouldn't wipe it. */
export const knowsManga = (value: unknown): boolean => isObject(value) && "manga" in value;

/** Reads what a browser sent, or null when it isn't something the site would save. */
export function toSaved(value: unknown): Saved | null {
  if (!isObject(value)) return null;
  // A page that was opened before anything could be hidden sends nothing about it.
  const { seen, watch, hidden = [], manga = null } = value;
  const board = withGradesOfToday(value.board);
  return (board === null || isBoard(board)) && isAnimeList(seen) && isWatchList(watch) && isAnimeList(hidden) && (manga === null || isShelf(manga)) ? { board, seen, watch, hidden, manga } : null;
}

/** What the database keeps. It has no column for what's hidden or for manga, so those go inside the board. */
export type Row = Record<"board" | "seen" | "watch", unknown>;

export function toRow({ hidden, manga, board, ...lists }: Saved): Row {
  return { ...lists, board: hidden.length > 0 || manga ? { ...(board ?? EMPTY), ...(hidden.length > 0 && { hidden }), ...(manga && { manga }) } : board };
}

/** Reads what the database has, which was checked when it was saved. */
export function fromRow({ board: kept, seen, watch }: Row): Saved {
  const { hidden = [], manga = null, ...board } = isObject(kept) ? kept : {};
  return { board: isObject(kept) ? withGradesOfToday(board) : null, seen, watch, hidden, manga } as Saved;
}

export interface Did {
  kind: "graded" | "rushmore" | "seen" | "watch" | "started" | "favorite";
  /** The show's name on the board. */
  show: string;
  grade?: string;
}

/** What someone did between two saves. Taking things away isn't news. */
export function whatChanged(before: Saved, after: Saved): Did[] {
  const added = (kind: Did["kind"], had: Anime[], has: Anime[]): Did[] => {
    const ids = new Set(had.map(({ id }) => id));
    return has.filter(({ id }) => !ids.has(id)).map(({ id }) => ({ kind, show: `anime-${id}` }));
  };
  const { four = [], grades = {}, favorite } = before.board ?? {};
  const now = after.board?.favorite;
  return [
    ...added("seen", before.seen, after.seen),
    ...added("watch", before.watch, after.watch.filter((one) => !isWatching(one))),
    ...added("started", before.watch.filter(isWatching), after.watch.filter(isWatching)),
    ...Object.entries(after.board?.grades ?? {})
      // A show that another one pushed off Mt. Rushmore lands on S by itself.
      .filter(([show, grade]) => grades[show] !== grade && !four.includes(show))
      .map(([show, grade]): Did => ({ kind: "graded", show, grade })),
    ...(after.board?.four ?? [])
      .filter((show) => show && !four.includes(show))
      .map((show): Did => ({ kind: "rushmore", show })),
    ...(now && now.name !== favorite?.name ? [{ kind: "favorite" as const, show: now.name }] : []),
  ];
}
