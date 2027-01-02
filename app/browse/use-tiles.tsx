import { useRef, useState } from "react";
import type { Anime } from "../../lib/catalog";
import { nameOf } from "../../lib/shows";
import type { Status } from "../../lib/status";
import { isComing, sayListed } from "../../lib/watching";
import type { useCollection } from "../collection";
import { useGrader } from "../grade/use-grader";
import { useListName } from "../side";
import type { Undoable } from "../undo-bar";
import { HIDDEN } from "../discover/hidden-href";
import { FindTile, KnownTile } from "./tiles";

const says = ({ title }: Anime, to: Status | null, from: Status | undefined, list: string): string => {
  if (to === "seen") return `${title} is marked as seen.`;
  if (to === "watching" || to === "wanted") return sayListed(to, from === "watching" || from === "wanted", list);
  if (to === "hidden") return `${title} is hidden.`;
  if (from === "hidden") return `${title} isn’t hidden anymore.`;
  return from === "seen" ? `${title} isn’t marked as seen anymore.` : `${title} is off your ${list}.`;
};

/**
 * The tiles of a page of anime: the ones with a grade show it, and the others ask where someone is with them. A page
 * that has a bar of its own for what changed takes the news in `onLast`.
 */
export function useTiles(collection: ReturnType<typeof useCollection>, from: string, onLast?: (last: Undoable | null) => void) {
  const { board, ranked, statusOf, setStatus } = collection;
  const list = useListName();
  const [last, setOwnLast] = useState<Undoable | null>(null);
  const setLast = onLast ?? setOwnLast;
  const { gradeOne, gradeAll, dialog, asOf } = useGrader(collection, setLast);
  /** What they changed while the page was open. Those stay where they are, or the next one would slide under the finger. */
  const [changed, setChanged] = useState<ReadonlySet<number>>(new Set());
  /** How to take back each show they marked one by one. */
  const takeBack = useRef(new Map<number, () => void>());

  const keep = (anime: Anime[]) => setChanged((before) => new Set([...before, ...anime.map(({ id }) => id)]));
  const change = (anime: Anime[], to: Status | null) => {
    keep(anime);
    return setStatus(anime, to);
  };

  const choose = (anime: Anime, to: Status | null) => {
    const undo = change([anime], to);
    setLast({ text: says(anime, to, statusOf(anime.id), list), undo, ...(to === "hidden" && { link: HIDDEN }), ...(to === "seen" && { next: { text: "Grade it", onClick: () => grade(anime) } }) });
  };
  const grade = (anime: Anime) => {
    keep([anime]);
    gradeOne(nameOf(anime.id));
  };

  /** For marking many. Tapping one again puts it back where it was, on the watch list or nowhere. */
  const toggle = (anime: Anime) => {
    const back = takeBack.current.get(anime.id);
    takeBack.current.delete(anime.id);
    setLast(null);
    if (statusOf(anime.id) !== "seen") takeBack.current.set(anime.id, change([anime], "seen"));
    else if (back) back();
    else change([anime], null);
  };

  /** Marks all that aren't on a list yet. Someone who's still watching a show hasn't seen it, and nobody has seen one that isn't out. */
  const markAll = (anime: Anime[]) => {
    const free = anime.filter((one) => !statusOf(one.id) && !isComing(one));
    setLast({ text: `${free.length === 1 ? "1 show is" : `${free.length} shows are`} marked as seen.`, undo: change(free, "seen") });
  };

  const tile = (anime: Anime, isMarking = false, when?: string) => {
    const show = ranked(anime.id);
    if (show) return <KnownTile key={anime.id} anime={anime} href={show.href} grade={board.four.includes(show.name) ? "four" : board.grades[show.name]} />;
    return (
      <FindTile
        key={anime.id}
        anime={anime}
        from={from}
        hasPeek
        when={when}
        status={statusOf(anime.id)}
        onChoose={(to) => choose(anime, to)}
        onGrade={() => grade(anime)}
        {...(isMarking && { onMark: () => toggle(anime) })}
      />
    );
  };

  return { tile, markAll, changed, setLast, gradeAll, dialog, asOf, bar: { last, onDone: () => setLast(null) } };
}
