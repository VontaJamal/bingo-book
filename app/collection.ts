import { useMemo } from "react";
import { type Board, type Drop, move, restore } from "../lib/board";
import type { Anime } from "../lib/catalog";
import { nameOf, type Show, toShow } from "../lib/shows";
import { savedAs } from "./saved";

const boards = savedAs("board");
const picks = savedAs("seen-anime");

/**
 * Everything someone has seen: the shows on the list, and the ones they've picked
 * from the catalog. Kept in the browser until there are accounts.
 */
export function useCollection(listed: Show[], start: Board) {
  const savedPicks = picks.useSaved();
  const savedBoard = boards.useSaved();

  const { shows, board } = useMemo(() => {
    const onList = new Set(listed.filter((show) => !show.isFranchise).map((show) => show.cover?.id));
    const added = (Array.isArray(savedPicks) ? (savedPicks as Anime[]) : []).filter(({ id }) => !onList.has(id));
    const shows = [...listed, ...added.map(toShow)];
    return { shows, board: restore(start, savedBoard, added.map(({ id }) => nameOf(id))) };
  }, [listed, start, savedPicks, savedBoard]);

  const byId = useMemo(
    () => new Map(shows.filter((show) => show.cover && !show.isFranchise).map((show) => [show.cover?.id, show])),
    [shows],
  );
  const isRanked = (name: string) => name in board.grades || board.four.includes(name);
  const kept = Array.isArray(savedPicks) ? (savedPicks as Anime[]) : [];

  return {
    shows,
    board,
    /** Seen, but without a grade yet. */
    ungraded: shows.filter(({ name }) => !isRanked(name)),
    /** The show for a catalog anime, when they've seen it. */
    find: (id: number) => byId.get(id),
    /** Where a catalog anime stands on the board, by itself or as part of a franchise. */
    ranked(id: number) {
      const show = byId.get(id) ?? shows.find(({ includes }) => includes.includes(id));
      return show && isRanked(show.name) ? { show, grade: board.grades[show.name] } : undefined;
    },
    place: (name: string, to: Drop) => boards.save(move(board, name, to)),
    /** Puts back a board from before a change. */
    undo: (before: Board) => boards.save(before),
    /** Marks anime as seen or not. One with a grade stays, so a stray tap can't lose it. */
    setSeen(anime: Anime[], isSeen: boolean) {
      const next = new Map(kept.map((one) => [one.id, one]));
      for (const one of anime) {
        if (isSeen) next.set(one.id, one);
        else if (!isRanked(nameOf(one.id))) next.delete(one.id);
      }
      picks.save([...next.values()]);
    },
    /** Takes a picked anime back off the board, grade and all. */
    forget(id: number) {
      const { [nameOf(id)]: _, ...grades } = board.grades;
      boards.save({ ...board, grades });
      picks.save(kept.filter((one) => one.id !== id));
    },
  };
}
