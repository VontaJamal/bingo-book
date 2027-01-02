import { useContext, useMemo } from "react";
import { type Board, type Drop, EMPTY, type Favorite, move, setFavorite, setMusic, standFor, takeDown, takeOut, type Whole } from "../lib/board";
import { type Anime, isHiddenWith } from "../lib/catalog";
import type { Grade } from "../lib/rankings";
import { withoutEpisode } from "../lib/watching";
import { collect, favoriteOf, nameOf, type Show } from "../lib/shows";
import { HAS_ACCOUNTS } from "../lib/site";
import { spotIn, type SeasonedShow, type Spot, toAnime } from "../lib/seasons";
import { moveTo, putBack, type Status, statusOf, without } from "../lib/status";
import { isWatching, type Listed } from "../lib/watching";
import { useAccount } from "./account";
import { AccountCopyContext } from "./account-copy";
import { readSaved, save, useSaved } from "./saved";

const NO_SHOWS: Show[] = [];

/** Says what a show on Mt. Rushmore stands for once that's found, which can be after other changes or on another page. */
export function standOnceFound(name: string, as: Whole) {
  const board = readSaved().board as Board | null;
  if (board?.four.includes(name) && !board.whole?.[name]) save({ board: standFor(board, name, as) });
}

/**
 * Everything someone keeps: the shows on the list, the ones they've added as seen,
 * and the ones they're watching or want to watch.
 *
 * With accounts, the list in data/ is only its owner's. Everyone else starts empty.
 */
export function useCollection(ownersList: Show[], ownersBoard: Board) {
  const account = useAccount();
  const inBrowser = useSaved();
  const copy = useContext(AccountCopyContext);
  // Someone else may have used this browser before.
  const isCopy = copy !== null && account.status === "loading" && !(account.isMember && account.email === copy.email);
  const { isOwner } = isCopy ? copy : account;
  const hasList = !HAS_ACCOUNTS || isOwner;
  const listed = hasList ? ownersList : NO_SHOWS;
  const start = hasList ? ownersBoard : EMPTY;
  const { board: savedBoard, seen, watch, hidden } = isCopy ? copy.saved : inBrowser;

  const { shows, board } = useMemo(() => collect(listed, start, { board: savedBoard, seen }), [listed, start, seen, savedBoard]);

  const byId = useMemo(() => new Map(shows.flatMap((show) => (show.id === null ? [] : [[show.id, show] as const]))), [shows]);
  const franchises = useMemo(() => new Map(shows.flatMap((show) => show.includes.map((id) => [id, show] as const))), [shows]);
  const isRanked = (name: string) => name in board.grades || board.four.includes(name);

  /**
   * Saves a board with an anime on it that may not be on their list yet. From then on it's one they've seen, and one they're
   * in the middle of stays on the watch list with its episode. What it returns puts everything back.
   */
  const saveWith = (next: Board, anime: Anime | null): (() => void) => {
    if (!anime || byId.has(anime.id)) {
      save({ board: next });
      return () => save({ board });
    }
    const { id } = anime;
    save({
      board: next,
      seen: [...without(seen, [id]), withoutEpisode(anime)],
      watch: watch.filter((one) => one.id !== id || isWatching(one)),
      hidden: without(hidden, [id]),
    });
    return () => save({ board, ...putBack(readSaved(), { seen, watch, hidden }, [id]) });
  };

  /** Whether an anime has a grade by itself. As a part of a franchise it can still be on a list. */
  const hasGrade = (id: number) => isRanked(byId.get(id)?.name ?? nameOf(id));

  /**
   * Moves anime to one of the lists, or with null off them. One with a grade keeps it, and can still be on the watch list,
   * to see it again. What it returns puts these back as they were, episodes and all.
   */
  const setStatus = (anime: Anime[], to: Status | null): (() => void) => {
    const free = anime.filter(({ id }) => !hasGrade(id));
    const graded = anime.filter(({ id }) => hasGrade(id));
    const next = moveTo({ seen, watch, hidden }, free, to);
    save({ ...next, watch: moveTo(next, graded, to).watch });
    return () => save(putBack(readSaved(), { seen, watch, hidden }, anime.map(({ id }) => id)));
  };

  /**
   * Says which episode of a show they're on. The other seasons they've started make way, because a show has one place.
   * What it returns puts all of them back.
   */
  const setSpot = (show: SeasonedShow, { season, episode }: Spot): (() => void) => {
    const ids = show.seasons.map(({ id }) => id);
    const old = watch.find((one) => ids.includes(one.id) && isWatching(one));
    const at = old ? watch.indexOf(old) : watch.length;
    const isOther = (one: Listed) => !(ids.includes(one.id) && isWatching(one)) && one.id !== season.id;
    const place = watch.slice(0, at).filter(isOther).length;
    save({
      watch: watch.filter(isOther).toSpliced(place, 0, { ...toAnime(season), episode }),
      ...(!hasGrade(season.id) && { seen: without(seen, [season.id]) }),
      hidden: without(hidden, [season.id]),
    });
    return () => save(putBack(readSaved(), { seen, watch, hidden }, ids));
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
    hasGrade,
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
    /** Their all-time favorite, or null. */
    favorite: favoriteOf(shows, board),
    /** Picks the all-time favorite, or with null takes it away. `anime` is for a show that isn't on their list yet. What it returns puts back the one before. */
    setFavorite: (favorite: Favorite | null, anime: Anime | null = null) => saveWith(setFavorite(board, favorite), anime),
    /** Puts music on their profile, or with null takes it off. What it returns puts back what was there. */
    setMusic(music: string | null): () => void {
      save({ board: setMusic(board, music) });
      return () => save({ board });
    },
    /**
     * Puts a show on the next free spot of Mt. Rushmore. `anime` is for one that isn't on their list yet. What it returns
     * takes only that show off again, and puts it back where it was.
     */
    putUp(name: string, anime: Anime | null = null): () => void {
      const grade = board.grades[name];
      const isNew = anime !== null && !byId.has(anime.id);
      saveWith(move(board, name, { four: board.four.length }), anime);
      return () => {
        const now = readSaved();
        if (!now.board) return;
        save({ board: takeDown(now.board as Board, name, grade), ...(isNew && putBack(now, { seen, watch, hidden }, [anime.id])) });
      };
    },
    /** A first grade, or a correction to it, so there's no older grade to go back to. */
    firstGrade(name: string, grade: Grade) {
      const { [name]: _, ...grades } = board.grades;
      save({ board: move({ ...board, grades }, name, { grade }) });
    },
    /** Grades an anime that isn't on their list yet. From then on it's one they've seen. */
    gradeSeen: (anime: Anime, grade: Grade) => saveWith(move(board, byId.get(anime.id)?.name ?? nameOf(anime.id), { grade }), anime),
    /** Takes a show out of the rankings, grade and all. What it returns puts it back. */
    takeOut(name: string): () => void {
      const isListed = listed.some((show) => show.name === name);
      save({ board: takeOut(board, name, isListed), ...(!isListed && { seen: seen.filter(({ id }) => nameOf(id) !== name) }) });
      return () => save({ board, seen });
    },
    /** Puts back a board from before a change. */
    undo: (before: Board) => save({ board: before }),
    statusOf: (id: number) => (byId.has(id) ? "seen" : statusOf({ seen, watch, hidden }, id)),
    setStatus,
    /** Takes an added anime back off the board, grade and all. What it returns puts the anime back. */
    forget(id: number): () => void {
      const { [nameOf(id)]: _, ...grades } = board.grades;
      save({ board: { ...board, grades }, seen: without(seen, [id]) });
      return () => save({ seen });
    },
    /** What they never want to see suggested, newest first. */
    hidden: [...hidden].reverse(),
    /** Whether an anime is hidden, by itself or along with its show. */
    isHidden: (anime: Anime) => hidden.some((one) => isHiddenWith(anime, one)),
    /** What they've started and what they want to watch, newest first. */
    watchList: [...watch].reverse(),
    /** Only what they've started, the last one they started first. */
    watching: watch.filter(isWatching).reverse(),
    /** Only what they haven't started. */
    wanted: watch.filter((one) => !isWatching(one)).reverse(),
    isOnWatchList: (id: number) => watch.some((one) => one.id === id),
    /** The last episode they watched, or undefined for a show they haven't started. */
    episodeOf: (id: number) => watch.find((one) => one.id === id)?.episode,
    /** Puts an anime on the watch list or takes it off. One they've started stays started. What it returns puts it back as it was. */
    setWatch: (anime: Anime, isOn: boolean) => setStatus([anime], !isOn ? null : watch.some((one) => one.id === anime.id && isWatching(one)) ? "watching" : "wanted"),
    /** Marks an anime as started, whether it was on the watch list or not. What it returns undoes that. */
    startWatching: (anime: Anime) => setStatus([anime], "watching"),
    /** Where they are in a show with seasons, or null when they haven't started any. */
    spotIn: (show: SeasonedShow) => spotIn(show, watch),
    setSpot,
    setEpisode: (id: number, episode: number) => save({ watch: watch.map((one) => (one.id === id ? { ...one, episode } : one)) }),
  };
}
