import Link from "next/link";
import { useState } from "react";
import type { Anime } from "../../lib/catalog";
import type { useCollection } from "../collection";
import { type Undoable, UndoBar } from "../undo-bar";
import { EpisodeCounter } from "./episode-counter";

interface Props {
  anime: Anime;
  total: number | null;
  lists: Pick<ReturnType<typeof useCollection>, "isOnWatchList" | "episodeOf" | "setWatch" | "startWatching" | "setEpisode">;
  /** They've seen all of it, so the page asks for a grade. */
  onSeen: () => void;
}

/** What to do with an anime they haven't seen: keep it for later, or keep track of the episode. */
export function WatchControl({ anime, total, lists, onSeen }: Props) {
  const { isOnWatchList, episodeOf, setWatch, startWatching, setEpisode } = lists;
  const [last, setLast] = useState<Undoable | null>(null);
  const episode = episodeOf(anime.id);
  const isLast = total !== null && total > 0 && episode === total;
  const takeOff = () => setLast({ text: `${anime.title} is off your watch list.`, undo: setWatch(anime, false) });

  return (
    <>
      {episode === undefined ? (
        <div className="keep">
          <button type="button" className="seen" onClick={onSeen}>I’ve seen it</button>
          <button type="button" className="seen" onClick={() => startWatching(anime)}>I’m watching it</button>
          {isOnWatchList(anime.id) ? (
            <p className="where" role="status">
              On your <Link href="/watch">watch list</Link>. <button type="button" className="quiet" onClick={takeOff}>Take it off</button>
            </p>
          ) : (
            <button type="button" className="seen" onClick={() => setWatch(anime, true)}>I want to watch it</button>
          )}
        </div>
      ) : (
        // One row, like the buttons it replaces, so the title above it stays put.
        <div className="keep">
          {total !== 1 && <EpisodeCounter title={anime.title} episode={episode} total={total} onChange={(next) => setEpisode(anime.id, next)} />}
          <p className="where">
            {total === 1 ? "You’re watching it, on" : "Episodes watched, on"} your <Link href="/watch">watch list</Link>. <button type="button" className="quiet" onClick={takeOff}>Take it off</button>
          </p>
          <button type="button" className={isLast ? "save" : "seen"} onClick={onSeen}>{isLast ? "Finished. Grade it" : "I finished it"}</button>
        </div>
      )}
      <UndoBar last={last} onDone={() => setLast(null)} />
    </>
  );
}
