import { useMemo } from "react";
import { type Board, type Drop, EMPTY, move, takeOut } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import type { Grade } from "../../lib/rankings";
import { boardOf, EMPTY_SHELF, mangaName, toMangaShow } from "../../lib/shelf";
import { without } from "../../lib/status";
import { readSaved, save, useSaved } from "../saved";

/** Everything someone keeps about manga. It has the same names as `useCollection`, so the board and the grading work with both. */
export function useMangaCollection() {
  const saved = useSaved().manga;
  const shelf = saved ?? EMPTY_SHELF;
  const { shows, board } = useMemo(() => ({ shows: shelf.seen.map(toMangaShow), board: boardOf(shelf) }), [shelf]);
  const isRanked = (name: string) => name in board.grades || board.four.includes(name);
  const byId = useMemo(() => new Map(shows.map((show) => [show.id, show])), [shows]);

  /** Changes what's on the shelf. What it returns puts back what was there, but keeps what they're into. */
  const change = ({ four, grades, was }: Board, seen: Anime[] = shelf.seen): (() => void) => {
    const { into } = readSaved().manga ?? {};
    save({ manga: { ...(into && { into }), four, grades, was, seen } });
    return () => save({ manga: { ...shelf, ...(readSaved().manga?.into && { into: readSaved().manga!.into! }) } });
  };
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
    putUp: (manga: Anime, spot = board.four.length) => change(move(board, mangaName(manga.id), { four: spot }), withOne(manga)),
    /** Marks a manga as read. */
    addRead: (manga: Anime) => change(board, withOne(manga)),
    firstGrade(name: string, grade: Grade) {
      const { [name]: _, ...grades } = board.grades;
      change(move({ ...board, grades }, name, { grade }));
    },
    /** Takes a manga off the shelf, grade and all. */
    takeOut: (name: string) => change(takeOut(board, name, false), shelf.seen.filter(({ id }) => mangaName(id) !== name)),
    forget: (id: number) => change(takeOut(board, mangaName(id), false), without(shelf.seen, [id])),
    undo: (before: Board) => void change(before),
  };
}
