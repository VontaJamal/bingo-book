"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { lazy, Suspense, useState } from "react";
import type { Board } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import { isPicture, toTint } from "../../lib/cover";
import type { Show } from "../../lib/shows";
import { bySoonest, type Episodes, guessComing, isDone, type Listed, sayNext, sayRelease } from "../../lib/watching";
import { remember } from "../anime/known";
import { NoCover } from "../board/poster";
import { Blanks, GRID } from "../browse/blanks";
import { DARK, LIGHT } from "../browse/browser";
import { FindTile } from "../browse/tiles";
import { useCollection } from "../collection";
import { SiteNav } from "../site-nav";
import { type Undoable, UndoBar } from "../undo-bar";
import { useIsHere } from "../use-is-here";
import { EpisodeCounter } from "./episode-counter";
import { useEpisodeName } from "./use-episode-name";
import { useEpisodes } from "./use-episodes";

const SearchDialog = lazy(async () => ({ default: (await import("../search/search-dialog")).SearchDialog }));

const SMALL = "min-h-11 cursor-pointer text-left text-lg font-semibold underline underline-offset-4";
const HEADING = "font-poster text-3xl leading-tight uppercase";
const pageOf = ({ id }: Anime) => `/anime?id=${id}&from=watch`;

interface CardProps {
  anime: Listed;
  episodes: Episodes | undefined;
  onEpisode: (episode: number) => void;
  onFinish: () => void;
  onTakeOff: () => void;
}

/** A show they've started. Everything keeps its place when the last episode turns it into a question. */
function WatchingCard({ anime, episodes = { total: null, next: null, coming: null }, onEpisode, onFinish, onTakeOff }: CardProps) {
  const [isBroken, setIsBroken] = useState(false);
  const { episode = 0 } = anime;
  const { total } = episodes;
  const name = useEpisodeName(total === 1 ? 0 : episode, episodes);
  const isLast = isDone(episode, episodes);
  return (
    <li data-tile className="started">
      <Link href={pageOf(anime)} onClick={() => remember(anime)} tabIndex={-1} aria-hidden="true">
        <span className="cover-box">
          <span className="cover" style={{ backgroundColor: toTint(anime.color) }}>
            {isPicture(anime.cover) && !isBroken
              ? <img src={anime.cover} alt="" loading="lazy" decoding="async" onError={() => setIsBroken(true)} />
              : <NoCover label={anime.title} />}
          </span>
        </span>
      </Link>
      <div>
        <h3><Link href={pageOf(anime)} onClick={() => remember(anime)}>{anime.title}</Link></h3>
        {total === 1
          ? <p className="next">Movie or single episode</p>
          : <EpisodeCounter title={anime.title} episode={episode} total={total} name={name} onChange={onEpisode} />}
        {total !== 1 && <p className="next">{isLast ? "That was the last one. How was it?" : sayNext(episode, episodes)}</p>}
        <div className="do">
          <button type="button" className="site-button" data-last={isLast || undefined} onClick={onFinish}>{isLast ? "Grade it" : "I finished it"}</button>
          <button type="button" className={`${SMALL} text-paper/70`} onClick={onTakeOff}>Take it off</button>
        </div>
      </div>
    </li>
  );
}

/** The shapes of shows they've started. globals.css shows as many as there are, up to these three. */
const BlankWatching = () => (
  <ul className="watching mt-5" aria-hidden="true">
    {[1, 2, 3].map((one) => (
      <li key={one} className="started">
        <span className="blank block aspect-[2/3]" />
        <div>
          <span className="blank block h-6 w-3/5" />
          <span className="blank mt-9 block h-[53px] w-[min(100%,270px)]" />
          <span className="blank mt-10 block h-12 w-32" />
        </div>
      </li>
    ))}
  </ul>
);

/** What someone is watching, with the episode they're on, what they want to watch, and what isn't out yet. */
export function WatchList({ listed, start }: { listed: Show[]; start: Board }) {
  const { watching, wanted, setWatch, setStatus, startWatching, setEpisode } = useCollection(listed, start);
  const episodesOf = useEpisodes([...watching, ...wanted].map(({ id }) => id));
  const waiting = wanted.map((anime) => {
    const known = episodesOf(anime.id);
    return { anime, coming: known ? known.coming : guessComing(anime) };
  });
  const out = waiting.filter(({ coming }) => !coming).map(({ anime }) => anime);
  const upcoming = waiting.flatMap(({ anime, coming }) => (coming ? [{ anime, coming }] : [])).sort((a, b) => bySoonest(a.coming, b.coming));
  const isHere = useIsHere();
  const [last, setLast] = useState<Undoable | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const router = useRouter();

  const grade = (anime: Anime) => {
    remember(anime);
    setStatus([anime], "seen");
    router.push(pageOf(anime)); // its page asks for the grade
  };
  const takeOff = (anime: Anime) => setLast({ text: `${anime.title} is off your watch list.`, undo: setWatch(anime, false) });

  return (
    <div className="min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main className="px-5 pt-5">
        <h1 className="font-poster text-5xl leading-none uppercase sm:text-7xl">Watch list</h1>

        <section aria-labelledby="watching" className="mt-8">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <h2 id="watching" className={HEADING}>Watching</h2>
            <button type="button" className={watching.length === 0 ? DARK : LIGHT} onClick={() => setIsAdding(true)}>Add a show</button>
          </div>
          {!isHere && <div className="if-watching"><BlankWatching /></div>}
          {watching.length === 0 ? (
            <p className={`mt-3 text-xl font-semibold ${isHere ? "" : "unless-watching"}`}>Shows you’ve started go here, with the episode you’re on.</p>
          ) : (
            <ul className="watching mt-5">
              {watching.map((anime) => (
                <WatchingCard
                  key={anime.id}
                  anime={anime}
                  episodes={episodesOf(anime.id)}
                  onEpisode={(episode) => setEpisode(anime.id, episode)}
                  onFinish={() => grade(anime)}
                  onTakeOff={() => takeOff(anime)}
                />
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="wanted" className={`mt-12 ${isHere ? "" : "unless-watching"}`}>
          <h2 id="wanted" className={HEADING}>Want to watch</h2>
          {!isHere && <div className="if-wanted"><div className={`${GRID} mt-5`}><Blanks count={6} /></div></div>}
          {out.length === 0 ? (
            <div className={`mt-3 text-xl font-semibold ${isHere ? "" : "unless-wanted"}`}>
              <p>Shows you want to watch go here.</p>
              <Link href="/discover" className={`${LIGHT} mt-4 inline-flex items-center`}>Find something on Discover</Link>
            </div>
          ) : (
            <div className={`${GRID} mt-5`}>
              {out.map((anime) => (
                <FindTile key={anime.id} anime={anime} from="watch">
                  <span className="flex flex-wrap gap-x-4">
                    <button
                      type="button"
                      className={SMALL}
                      onClick={() => {
                        setLast({ text: `${anime.title} is under Watching.`, undo: startWatching(anime) });
                      }}
                    >
                      Start watching
                    </button>
                    <button type="button" className={SMALL} onClick={() => grade(anime)}>I’ve seen it</button>
                    <button type="button" className={`${SMALL} text-paper/70`} onClick={() => takeOff(anime)}>Take it off</button>
                  </span>
                </FindTile>
              ))}
            </div>
          )}
        </section>

        {upcoming.length > 0 && (
          <section aria-labelledby="upcoming" className="mt-12">
            <h2 id="upcoming" className={HEADING}>Upcoming</h2>
            <div className={`${GRID} mt-5`}>
              {upcoming.map(({ anime, coming }) => (
                <FindTile key={anime.id} anime={anime} from="watch" when={sayRelease(coming)}>
                  <button type="button" className={`${SMALL} text-paper/70`} onClick={() => takeOff(anime)}>Take it off</button>
                </FindTile>
              ))}
            </div>
          </section>
        )}
      </main>
      {isAdding && (
        <Suspense fallback={null}>
          <SearchDialog
            isOpen
            to="Watching"
            onPick={startWatching}
            onClose={() => setIsAdding(false)}
          />
        </Suspense>
      )}
      <UndoBar last={last} onDone={() => setLast(null)} />
    </div>
  );
}
