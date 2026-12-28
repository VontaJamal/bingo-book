import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Anime } from "../../lib/catalog";
import { isComing, sayListed, sayNext } from "../../lib/watching";
import type { useCollection } from "../collection";
import { HIDDEN } from "../discover/hidden-href";
import { countThrough, findEpisode, firstAfter, type SeasonedShow, type Spot } from "../../lib/seasons";
import { type Undoable, UndoBar } from "../undo-bar";
import { EpisodeCounter } from "./episode-counter";
import { useEpisodeName } from "./use-episode-name";
import { useEpisodes } from "./use-episodes";

interface Props {
  anime: Anime;
  total: number | null;
  /** The show it's a season of, and how to switch the page to another one. */
  seasoned?: SeasonedShow | undefined;
  onSeason?: (id: number) => void;
  lists: Pick<ReturnType<typeof useCollection>, "statusOf" | "isOnWatchList" | "episodeOf" | "setStatus" | "setWatch" | "startWatching" | "setEpisode" | "spotIn" | "setSpot">;
  /** The page they came from. */
  back?: { href: string; label: string } | undefined;
  /** They've graded it before, so it's only here while it's on the watch list. */
  isAgain?: boolean;
  /** They've seen all of it. Without a grade, the page asks for one. What it returns undoes that. */
  onSeen: () => () => void;
}

/** Whether going back stays on this site. A browser that can't tell doesn't get the button. */
const canGoBack = () => (window as { navigation?: { canGoBack: boolean } }).navigation?.canGoBack ?? false;

/** What to do with an anime they haven't seen: keep it for later, or keep track of the episode. */
export function WatchControl({ anime, total, seasoned, onSeason, lists, back, isAgain = false, onSeen }: Props) {
  const { statusOf, isOnWatchList, episodeOf, setStatus, setWatch, startWatching, setEpisode } = lists;
  const [last, setLast] = useState<Undoable | null>(null);
  /** Takes back what they chose, from the season they were on, until they save or leave. */
  const [cancel, setCancel] = useState<{ undo: () => void; season: number } | null>(null);
  /** Every change is kept as it's made. Save says so, and that they're done choosing. */
  const [isSaved, setIsSaved] = useState(true);
  const router = useRouter();
  const episode = episodeOf(anime.id);
  const isCounting = episode !== undefined && total !== 1;
  const episodes = useEpisodes(isCounting ? [anime.id] : [])(anime.id);
  const name = useEpisodeName(isCounting ? episode : 0, episodes);
  const isWaiting = isComing(anime);
  const isLast = total !== null && total > 0 && episode === total;
  const takeOff = () => setLast({ text: `${anime.title} is off your watch list.`, undo: setWatch(anime, false) });
  const hide = () => setLast({ text: `${anime.title} is hidden.`, undo: setStatus([anime], "hidden"), link: HIDDEN });

  const spot = seasoned && lists.spotIn(seasoned);
  /** Where they are, when that's another season than this one. */
  const elsewhere = spot && spot.season.id !== anime.id ? spot : null;
  const isHereToo = seasoned?.seasons.find(({ id }) => id === anime.id);
  const start = () => (seasoned && isHereToo ? lists.setSpot(seasoned, { season: isHereToo, episode: 0 }) : startWatching(anime));

  /** Goes to an episode of another season, and the page goes along. */
  const goOn = (to: Spot | null) => {
    if (!seasoned || !to) return;
    const undo = lists.setSpot(seasoned, to);
    setCancel(cancel ?? { undo, season: anime.id });
    setIsSaved(false);
    if (to.season.id !== anime.id) onSeason?.(to.season.id);
  };
  const inAll = seasoned && seasoned.seasons[0]!.id !== anime.id && episode ? countThrough(seasoned, anime.id, episode) : null;
  const next = seasoned ? firstAfter(seasoned, anime.id) : null;
  const where = elsewhere && (
    <p className="where" role="status">You’re on {elsewhere.season.label.toLowerCase()}, episode {elsewhere.episode}.</p>
  );

  const finish = () => {
    const undo = onSeen();
    if (isAgain) setLast({ text: `You finished ${anime.title} again.`, undo });
  };

  if (isAgain && !isOnWatchList(anime.id)) return <>{where && <div className="keep">{where}</div>}<UndoBar last={last} onDone={() => setLast(null)} /></>;
  if (episode === undefined) {
    return (
      <>
        <div className="keep">
          {where}
          {!isWaiting && <button type="button" className="seen" onClick={finish}>I’ve seen it</button>}
          {!isWaiting && <button type="button" className="seen" onClick={() => { setCancel({ undo: start(), season: anime.id }); setIsSaved(false); setLast(null); }}>I’m watching it</button>}
          {elsewhere ? null : isOnWatchList(anime.id) ? (
            <p className="where" role="status">
              On your <Link href="/watch">watch list</Link>. <button type="button" className="quiet" onClick={takeOff}>Take it off</button>
            </p>
          ) : (
            <button type="button" className="seen" onClick={() => setWatch(anime, true)}>{isWaiting ? "I’m waiting on it" : "I want to watch it"}</button>
          )}
          {elsewhere ? null : statusOf(anime.id) === "hidden" ? (
            <p className="where" role="status">
              <Link href={HIDDEN.href}>Hidden</Link>, so it isn’t suggested. <button type="button" className="quiet" onClick={() => setLast({ text: `${anime.title} isn’t hidden anymore.`, undo: setStatus([anime], null) })}>Unhide</button>
            </p>
          ) : (
            <button type="button" className="quiet" onClick={hide}>Hide it</button>
          )}
        </div>
        <UndoBar last={last} onDone={() => setLast(null)} />
      </>
    );
  }

  const goBack = back
    ? <Link className="seen" href={back.href} transitionTypes={["back"]}>Back to {back.label}</Link>
    : canGoBack() && <button type="button" className="seen" onClick={() => router.back()}>Go back</button>;

  return (
    <>
      {/* One row, like the buttons it replaces, so the title above it stays put. */}
      <div className="keep" data-counting={isCounting || undefined} onInput={() => setIsSaved(false)}>
        {isCounting && <EpisodeCounter title={anime.title} episode={episode} total={total} name={name} inAll={inAll} goesOn={next !== null} onPast={seasoned && ((past, isTyped) => goOn(isTyped ? findEpisode(seasoned, past) : next))} next={episodes ? sayNext(episode, episodes) : null} onChange={(next) => { setEpisode(anime.id, next); setIsSaved(false); }} />}
        {isLast && isCounting
          ? <button type="button" className="save" onClick={finish}>{isAgain ? "Finished again" : "Finished. Grade it"}</button>
          : <button type="button" className="save" aria-disabled={isSaved} onClick={() => { setIsSaved(true); setCancel(null); }}>{isSaved ? "Saved" : "Save"}</button>}
        <span className="sr-only" role="status">{isSaved && "Saved"}</span>
        {goBack}
        {cancel ? (
          <button type="button" className="quiet" onClick={() => { cancel.undo(); setCancel(null); if (cancel.season !== anime.id) onSeason?.(cancel.season); }}>Cancel</button>
        ) : (
          <div className="more">
            {!isLast && <button type="button" className="quiet" onClick={finish}>I finished it</button>}
            <button type="button" className="quiet" onClick={() => setLast({ text: sayListed("wanted", true), undo: setStatus([anime], "wanted") })}>Stop watching</button>
            <button type="button" className="quiet" onClick={takeOff}>Take it off</button>
          </div>
        )}
      </div>
      <UndoBar last={last} onDone={() => setLast(null)} />
    </>
  );
}
