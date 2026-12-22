import { useMemo } from "react";
import { type Board, type Drop, EMPTY, move, standFor, takeOut, type Whole } from "../lib/board";
import type { Anime } from "../lib/catalog";
import type { Grade } from "../lib/rankings";
import { collect, nameOf, type Show } from "../lib/shows";
import { HAS_ACCOUNTS } from "../lib/site";
import { isWatching, type Listed, withoutEpisode } from "../lib/watching";
import { useAccount } from "./account";
import { readSaved, save, useSaved } from "./saved";

const NO_SHOWS: Show[] = [];

const without = <T extends Anime>(anime: T[], ids: Iterable<number>): T[] => {
  const gone = new Set(ids);
  return anime.filter(({ id }) => !gone.has(id));
};

/**
 * Everything someone keeps: the shows on the list, the ones they've added as seen,
 * and the ones they're watching or want to watch.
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

  /** Puts one anime on the watch list back as it is now. The others may have changed by then, so they stay. */
  const putBack = (id: number) => {
    const at = watch.findIndex((one) => one.id === id);
    const before = watch[at];
    const now = without<Listed>(readSaved().watch, [id]);
    save({ watch: before ? now.toSpliced(at, 0, before) : now });
  };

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
      if (isSeen) save({ seen: [...without(seen, ids), ...anime.map(withoutEpisode)], watch: without(watch, ids) });
      else save({ seen: without(seen, ids.filter((id) => !isRanked(nameOf(id)))) });
    },
    /** Takes an added anime back off the board, grade and all. What it returns puts the anime back. */
    forget(id: number): () => void {
      const { [nameOf(id)]: _, ...grades } = board.grades;
      save({ board: { ...board, grades }, seen: without(seen, [id]) });
      return () => save({ seen });
    },
    /** What they've started and what they want to watch, newest first. */
    watchList: [...watch].reverse(),
    /** Only what they've started, the last one they started first. */
    watching: watch.filter(isWatching).reverse(),
    /** Only what they haven't started. */
    wanted: watch.filter((one) => !isWatching(one)).reverse(),
    isOnWatchList: (id: number) => watch.some((one) => one.id === id),
    /** The last episode they watched, or undefined for a show they haven't started. */
    episodeOf: (id: number) => watch.find((one) => one.id === id)?.episode,
    /** Puts an anime on the watch list or takes it off. What it returns puts it back as it was, episode and all. */
    setWatch(anime: Anime, isOn: boolean): () => void {
      const others = without(watch, [anime.id]);
      save({ watch: isOn ? [...others, { ...watch.find(({ id }) => id === anime.id), ...anime }] : others });
      return () => putBack(anime.id);
    },
    /** Marks an anime as started, whether it was on the watch list or not. What it returns undoes that. */
    startWatching(anime: Anime): () => void {
      save({ watch: [...without(watch, [anime.id]), { ...anime, episode: 0 }] });
      return () => putBack(anime.id);
    },
    setEpisode: (id: number, episode: number) => save({ watch: watch.map((one) => (one.id === id ? { ...one, episode } : one)) }),
  };
}
