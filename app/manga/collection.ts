import { useMemo } from "react";
import { type Board, type Drop, EMPTY, move, takeOut } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import type { Grade } from "../../lib/rankings";
import { boardOf, EMPTY_SHELF, isDue, mangaName, type Reading, toMangaShow, withListed } from "../../lib/shelf";
import { type Status, without } from "../../lib/status";
import { isWatching } from "../../lib/watching";
import { readSaved, save, useSaved } from "../saved";

/** Everything someone keeps about manga. It has the same names as `useCollection`, so the board and the grading work with both. */
export function useMangaCollection() {
  const saved = useSaved().manga;
  const shelf = saved ?? EMPTY_SHELF;
  const list = shelf.list ?? [];
  const asOf = shelf.asOf ?? {};
  const { shows, board } = useMemo(() => ({ shows: shelf.seen.map(toMangaShow), board: boardOf(shelf) }), [shelf]);
  const isRanked = (name: string) => name in board.grades || board.four.includes(name);
  const byId = useMemo(() => new Map(shows.map((show) => [show.id, show])), [shows]);

  /** Changes what's on the shelf. What it returns puts back what was there, but keeps what they're into. */
  const change = ({ four, grades, was }: Board, seen: Anime[] = shelf.seen, to: Reading[] = list, grown: Record<string, number | undefined> = asOf): (() => void) => {
    const { into, ever } = readSaved().manga ?? {};
    const since = Object.fromEntries(Object.entries(grown).flatMap(([name, chapter]) => (chapter !== undefined && (name in grades || four.includes(name)) ? [[name, chapter]] : [])));
    save({ manga: { ...(into && { into }), four, grades, was, seen, ...(to.length > 0 && { list: to }), ...(ever && { ever }), ...(Object.keys(since).length > 0 && { asOf: since }) } });
    return () => save({ manga: { ...shelf, ...(readSaved().manga?.into && { into: readSaved().manga!.into! }) } });
  };
  const onList = (id: number) => list.find((one) => one.id === id);
  /** Once it's read, it isn't waiting anymore. One they're in the middle of stays, because many of the best aren't finished. */
  const started = (id: number) => list.filter((one) => one.id !== id || isWatching(one));
  /** The chapter a grade goes with, once they give it or keep it. Nothing's left to ask about one they're done with. */
  const settled = (id: number, isAll: boolean) => ({ ...asOf, [mangaName(id)]: isAll ? undefined : onList(id)?.episode });
  const off = (id: number) => ({ ...asOf, [mangaName(id)]: undefined });
  const withOne = (manga: Anime) => (byId.has(manga.id) ? shelf.seen : [...shelf.seen, manga]);

  return {
    shows,
    board,
    start: EMPTY,
    /** Read, but without a grade yet. */
    ungraded: shows.filter(({ name }) => !isRanked(name)),
    rankedShows: shows.filter(({ name }) => isRanked(name)),
    find: (id: number) => byId.get(id),
    ranked: (id: number) => (isRanked(mangaName(id)) ? byId.get(id) : undefined),
    place: (name: string, to: Drop) => void change(move(board, name, to)),
    /** Puts a manga on Mt. Rushmore, on the next free spot unless it takes the place of another one. */
    putUp: (manga: Anime, spot = board.four.length) => change(move(board, mangaName(manga.id), { four: spot }), withOne(manga), started(manga.id)),
    /** Marks a manga as read. */
    addRead: (manga: Anime) => change(board, withOne(manga), without(list, [manga.id]), { ...settled(manga.id, false), ...asOf }),
    firstGrade(name: string, grade: Grade) {
      const { [name]: _, ...grades } = board.grades;
      change(move({ ...board, grades }, name, { grade }));
    },
    /** Grades a manga, which may not be on the shelf yet. With `isAll` they're done with it. Otherwise it stays on the list, at the chapter they're on. */
    gradeRead(manga: Anime, grade: Grade, isAll: boolean) {
      const name = mangaName(manga.id);
      const { [name]: _, ...grades } = board.grades;
      return change(move({ ...board, grades }, name, { grade }), withOne(manga), isAll ? without(list, [manga.id]) : started(manga.id), settled(manga.id, isAll));
    },
    /** Keeps the grade it has, now that they've read more. */
    keepGrade: (manga: Anime, isAll: boolean) => change(board, withOne(manga), isAll ? without(list, [manga.id]) : started(manga.id), settled(manga.id, isAll)),
    /** Whether to ask about its grade again, at the end of a part. */
    isDue: (id: number, end: number | null) => isRanked(mangaName(id)) && isDue(asOf[mangaName(id)], onList(id)?.episode, end),
    /** Takes a manga off the shelf, grade and all. */
    takeOut: (name: string) => change(takeOut(board, name, false), shelf.seen.filter(({ id }) => mangaName(id) !== name)),
    forget: (id: number) => change(takeOut(board, mangaName(id), false), without(shelf.seen, [id])),
    /** What they've started, and what they want to read, newest first. */
    reading: list.filter(isWatching).reverse(),
    wanted: list.filter((one) => !isWatching(one)).reverse(),
    onList,
    statusOf: (id: number): Status | undefined => {
      const listed = onList(id);
      return listed && isWatching(listed) ? "watching" : byId.has(id) ? "seen" : listed && "wanted";
    },
    want: (manga: Anime) => change(board, shelf.seen, withListed(list, { ...manga, episode: undefined! })),
    /** Says which chapter they're on, 0 when they've only just started. */
    readTo(manga: Reading, episode: number) {
      const name = mangaName(manga.id);
      const before = onList(manga.id)?.episode;
      return change(board, shelf.seen, withListed(list, { ...onList(manga.id), ...manga, episode }), { ...asOf, [name]: before === undefined ? 0 : (asOf[name] ?? before) });
    },
    takeOffList: (id: number) => change(board, shelf.seen, without(list, [id]), off(id)),
    undo: (before: Board) => void change(before),
  };
}
