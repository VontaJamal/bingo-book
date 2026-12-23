import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Anime } from "../../lib/catalog";
import type { useCollection } from "../collection";
import { type Undoable, UndoBar } from "../undo-bar";
import { EpisodeCounter } from "./episode-counter";
import { useEpisodeName } from "./use-episode-name";
import { useEpisodes } from "./use-episodes";

interface Props {
  anime: Anime;
  total: number | null;
  lists: Pick<ReturnType<typeof useCollection>, "isOnWatchList" | "episodeOf" | "setStatus" | "setWatch" | "startWatching" | "setEpisode">;
  /** The page they came from. */
  back?: { href: string; label: string } | undefined;
  /** They've seen all of it, so the page asks for a grade. */
  onSeen: () => void;
}

/** Whether going back stays on this site. A browser that can't tell doesn't get the button. */
const canGoBack = () => (window as { navigation?: { canGoBack: boolean } }).navigation?.canGoBack ?? false;

/** What to do with an anime they haven't seen: keep it for later, or keep track of the episode. */
export function WatchControl({ anime, total, lists, back, onSeen }: Props) {
  const { isOnWatchList, episodeOf, setStatus, setWatch, startWatching, setEpisode } = lists;
  const [last, setLast] = useState<Undoable | null>(null);
  /** Takes back "I'm watching it", until they save it or leave. */
  const [cancel, setCancel] = useState<(() => void) | null>(null);
  const router = useRouter();
  const episode = episodeOf(anime.id);
  const isCounting = episode !== undefined && total !== 1;
  const name = useEpisodeName(isCounting ? episode : 0, useEpisodes(isCounting ? [anime.id] : [])(anime.id));
  const isLast = total !== null && total > 0 && episode === total;
  const takeOff = () => setLast({ text: `${anime.title} is off your watch list.`, undo: setWatch(anime, false) });

  if (episode === undefined) {
    return (
      <>
        <div className="keep">
          <button type="button" className="seen" onClick={onSeen}>I’ve seen it</button>
          <button type="button" className="seen" onClick={() => { const undo = startWatching(anime); setCancel(() => undo); setLast(null); }}>I’m watching it</button>
          {isOnWatchList(anime.id) ? (
            <p className="where" role="status">
              On your <Link href="/watch">watch list</Link>. <button type="button" className="quiet" onClick={takeOff}>Take it off</button>
            </p>
          ) : (
            <button type="button" className="seen" onClick={() => setWatch(anime, true)}>I want to watch it</button>
          )}
        </div>
        <UndoBar last={last} onDone={() => setLast(null)} />
      </>
    );
  }

  // Every change is saved as it's made, so leaving any other way keeps it too.
  const done = back
    ? <Link className="save" href={back.href} transitionTypes={["back"]}>Save, back to {back.label}</Link>
    : canGoBack()
      ? <button type="button" className="save" onClick={() => router.back()}>Save and go back</button>
      : cancel && <button type="button" className="save" onClick={() => setCancel(null)}>Save</button>;

  return (
    <>
      {/* One row, like the buttons it replaces, so the title above it stays put. */}
      <div className="keep" data-counting={isCounting || undefined}>
        {isCounting && <EpisodeCounter title={anime.title} episode={episode} total={total} name={name} onChange={(next) => setEpisode(anime.id, next)} />}
        {isLast && total !== 1 ? <button type="button" className="save" onClick={onSeen}>Finished. Grade it</button> : done}
        {cancel ? (
          <button type="button" className="quiet" onClick={() => { cancel(); setCancel(null); }}>Cancel</button>
        ) : (
          <div className="more">
            {!isLast && <button type="button" className="quiet" onClick={onSeen}>I finished it</button>}
            <button type="button" className="quiet" onClick={() => setLast({ text: `${anime.title} is under Want to watch.`, undo: setStatus([anime], "wanted") })}>Stop watching</button>
            <button type="button" className="quiet" onClick={takeOff}>Take it off my watch list</button>
          </div>
        )}
      </div>
      <UndoBar last={last} onDone={() => setLast(null)} />
    </>
  );
}
