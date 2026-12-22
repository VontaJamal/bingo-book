import { useMemo } from "react";
import { type Board, type Drop, EMPTY, move, standFor, takeOut, type Whole } from "../lib/board";
import type { Anime } from "../lib/catalog";
import type { Grade } from "../lib/rankings";
import { collect, nameOf, type Show } from "../lib/shows";
import { HAS_ACCOUNTS } from "../lib/site";
import { useAccount } from "./account";
import { save, useSaved } from "./saved";

const NO_SHOWS: Show[] = [];

const without = (anime: Anime[], ids: Iterable<number>): Anime[] => {
  const gone = new Set(ids);
  return anime.filter(({ id }) => !gone.has(id));
};

/**
 * Everything someone keeps: the shows on the list, the ones they've added as seen,
 * and the ones they want to watch.
 *
 * With accounts, the list in data/ is only its owner's. Everyone else starts empty.
 */
export function useCollection(ownersList: Show[], ownersBoard: Board) {
  const { isOwner } = useAccount();
  const hasList = !HAS_ACCOUNTS || isOwner;
  const listed = hasList ? ownersList : NO_SHOWS;
  const start = hasList ? ownersBoard : EMPTY;
  const { board: savedBoard, seen, watch } = useSaved();

  const { shows, board } = useMemo(() => collect(listed, start, { board: savedBoard, seen }), [listed, start, seen, savedBoard]);

  const byId = useMemo(() => new Map(shows.flatMap((show) => (show.id === null ? [] : [[show.id, show] as const]))), [shows]);
  const franchises = useMemo(() => new Map(shows.flatMap((show) => show.includes.map((id) => [id, show] as const))), [shows]);
  const isRanked = (name: string) => name in board.grades || board.four.includes(name);

  return {
    shows,
    board,
    /** The board they started from. */
    start,
    /** Whether the shows with a page of their own are on their list. */
    hasList,
    /** Seen, but without a grade yet. */
    ungraded: shows.filter(({ name }) => !isRanked(name)),
    /** The show for a catalog anime, when they've seen it. */
    find: (id: number) => byId.get(id),
    /** The show on the board that covers a catalog anime, by itself or as part of a franchise. */
    ranked(id: number) {
      const show = byId.get(id) ?? franchises.get(id);
      return show && isRanked(show.name) ? show : undefined;
    },
    /** Everything with a grade or on Mt. Rushmore. */
    rankedShows: shows.filter(({ name }) => isRanked(name)),
    place: (name: string, to: Drop) => save({ board: move(board, name, to) }),
    /** Says whether a show on Mt. Rushmore is there for its whole franchise, or, with null, just for itself. */
    stand: (name: string, as: Whole | null) => save({ board: standFor(board, name, as) }),
    /** A first grade, or a correction to it, so there's no older grade to go back to. */
    firstGrade(name: string, grade: Grade) {
      const { [name]: _, ...grades } = board.grades;
      save({ board: move({ ...board, grades }, name, { grade }) });
    },
    /** Adds an anime they've seen together with its grade. What it returns takes both away again. */
    add(anime: Anime, grade: Grade): () => void {
      save({ seen: [...without(seen, [anime.id]), anime], watch: without(watch, [anime.id]), board: move(board, nameOf(anime.id), { grade }) });
      return () => save({ seen, watch, board });
    },
    /** Takes a show out of the rankings, grade and all. What it returns puts it back. */
    takeOut(name: string): () => void {
      const isListed = listed.some((show) => show.name === name);
      save({ board: takeOut(board, name, isListed), ...(!isListed && { seen: seen.filter(({ id }) => nameOf(id) !== name) }) });
      return () => save({ board, seen });
    },
    /** Puts back a board from before a change. */
    undo: (before: Board) => save({ board: before }),
    /** Marks anime as seen or not. One with a grade stays, so a stray tap can't lose it. */
    setSeen(anime: Anime[], isSeen: boolean) {
      const ids = anime.map(({ id }) => id);
      if (isSeen) save({ seen: [...without(seen, ids), ...anime], watch: without(watch, ids) });
      else save({ seen: without(seen, ids.filter((id) => !isRanked(nameOf(id)))) });
    },
    /** Takes an added anime back off the board, grade and all. What it returns puts the anime back. */
    forget(id: number): () => void {
      const { [nameOf(id)]: _, ...grades } = board.grades;
      save({ board: { ...board, grades }, seen: without(seen, [id]) });
      return () => save({ seen });
    },
    /** What they want to watch, newest first. */
    watchList: [...watch].reverse(),
    isOnWatchList: (id: number) => watch.some((one) => one.id === id),
    setWatch: (anime: Anime, isOn: boolean) => save({ watch: isOn ? [...without(watch, [anime.id]), anime] : without(watch, [anime.id]) }),
  };
}
