"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { lazy, Suspense, useState } from "react";
import type { Board } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { isComing, sayListed, sayProgress, sayRelease, UP_NEXT } from "../../lib/watching";
import { remember } from "../anime/known";
import { Blanks } from "../browse/blanks";
import { DARK, LIGHT } from "../browse/browser";
import { FindTile } from "../browse/tiles";
import { usePlace } from "../browse/use-place";
import { useCollection } from "../collection";
import { SiteNav } from "../site-nav";
import { type Undoable, UndoBar } from "../undo-bar";
import { useIsHere } from "../use-is-here";
import { ClubPicks, useClubPicks } from "./club-picks";
import { splitWanted } from "./split-wanted";
import { useEpisodes } from "./use-episodes";

const SearchDialog = lazy(async () => ({ default: (await import("../search/search-dialog")).SearchDialog }));

const SMALL = "min-h-11 cursor-pointer text-left text-lg font-semibold underline underline-offset-4";
const HEADING = "font-poster text-3xl leading-tight uppercase";
/** Wider covers than on Discover: there are fewer of them, and "Black Clover Season 2" fits on one line. */
const GRID = "grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(176px,1fr))]";
const pageOf = ({ id }: Anime) => `/anime?id=${id}&from=watch`;

/** What someone's clubs picked and what they're watching, with the episode they're on, what they want to watch, and what isn't out yet. */
export function WatchList({ listed, start }: { listed: Show[]; start: Board }) {
  const lists = useCollection(listed, start);
  const { setWatch, setStatus, startWatching, isOnWatchList } = lists;
  const picks = useClubPicks(lists);
  /** What a club is watching has a place of its own. */
  const isPick = ({ id }: Anime) => picks.some(({ show }) => show.id === id);
  const watching = lists.watching.filter((one) => !isPick(one));
  const wanted = lists.wanted.filter((one) => !isPick(one));
  const episodesOf = useEpisodes([...picks.map(({ show }) => show.id), ...[...watching, ...wanted].map(({ id }) => id)]);
  const { upNext, upcoming } = splitWanted(wanted, episodesOf);
  const isHere = useIsHere();
  const [last, setLast] = useState<Undoable | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const router = useRouter();
  const place = usePlace("watch");

  const grade = (anime: Anime) => {
    remember(anime);
    setStatus([anime], "seen");
    router.push(pageOf(anime)); // its page asks for the grade
  };
  const begin = (anime: Anime) => setLast({ text: sayListed("watching", isOnWatchList(anime.id)), undo: startWatching(anime) });
  /** One that isn't out yet can only wait. */
  const add = (anime: Anime) => (isComing(anime) ? setLast({ text: sayListed("wanted", isOnWatchList(anime.id)), undo: setWatch(anime, true) }) : begin(anime));
  const takeOff = (anime: Anime) => setLast({ text: `${anime.title} is off your watch list.`, undo: setWatch(anime, false) });

  return (
    <div className="min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main {...place} className="px-5 pt-5">
        <h1 className="font-poster text-5xl leading-none uppercase sm:text-7xl">Watch list</h1>

        {picks.length > 0 && <ClubPicks picks={picks} heading={HEADING} lists={lists} episodesOf={episodesOf} small={SMALL} onChange={setLast} />}

        <section aria-labelledby="watching" className="mt-8">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <h2 id="watching" className={HEADING}>Watching</h2>
            <button type="button" className={watching.length === 0 ? DARK : LIGHT} onClick={() => setIsAdding(true)}>Add a show</button>
          </div>
          {!isHere && <div className="if-watching"><div className={`${GRID} mt-5`}><Blanks count={6} /></div></div>}
          {watching.length === 0 ? (
            <p className={`mt-3 text-xl font-semibold ${isHere ? "" : "unless-watching"}`}>Shows you’ve started go here, with the episode you’re on.</p>
          ) : (
            <div className={`${GRID} mt-5`}>
              {watching.map((anime) => <FindTile key={anime.id} anime={anime} from="watch" when={sayProgress(anime.episode ?? 0, episodesOf(anime.id))} />)}
            </div>
          )}
        </section>

        <section aria-labelledby="wanted" className={`mt-12 ${isHere ? "" : "unless-watching"}`}>
          <h2 id="wanted" className={HEADING}>{UP_NEXT}</h2>
          {!isHere && <div className="if-wanted"><div className={`${GRID} mt-5`}><Blanks count={6} /></div></div>}
          {upNext.length === 0 ? (
            <div className={`mt-3 text-xl font-semibold ${isHere ? "" : "unless-wanted"}`}>
              <p>Nothing lined up yet. What’s your next obsession?</p>
              <Link href="/discover" className={`${LIGHT} mt-4 inline-flex items-center`}>Find something on Discover</Link>
            </div>
          ) : (
            <div className={`${GRID} mt-5`}>
              {upNext.map((anime) => (
                <FindTile key={anime.id} anime={anime} from="watch">
                  <span className="flex flex-wrap gap-x-4">
                    <button
                      type="button"
                      className={SMALL}
                      onClick={() => begin(anime)}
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
            onPick={add}
            onClose={() => setIsAdding(false)}
          />
        </Suspense>
      )}
      <UndoBar last={last} onDone={() => setLast(null)} />
    </div>
  );
}
