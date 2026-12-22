"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import type { Board } from "../../lib/board";
import { type Anime, type AnimeDetails, fetchDetails, whenFree } from "../../lib/catalog";
import { type Show, toLarge } from "../../lib/shows";
import { Poster } from "../board/poster";
import { useCollection } from "../collection";
import { Details } from "../show/details";
import { GradeControl, RareActions } from "../show/grade-control";
import { useTakeOff } from "../show/use-take-off";
import { studioHref } from "../discover/studios";
import { SiteNav } from "../site-nav";
import { UndoBar } from "../undo-bar";
import { recall } from "./known";

function useDetails(id: number) {
  const [details, setDetails] = useState<AnimeDetails | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  // A layout effect, so it asks while the slash is still passing.
  useLayoutEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setDetails(null);
    setFailed(false);
    whenFree(() => fetchDetails(id, signal), signal).then(setDetails, () => signal.aborted || setFailed(true));
    return () => controller.abort();
  }, [id, tries]);

  return { details, failed, retry: () => setTries((n) => n + 1) };
}

/** The pages an anime can be opened from, besides a show's own. */
const PLACES: Record<string, { href: string; label: string } | undefined> = {
  discover: { href: "/discover", label: "Discover" },
  watch: { href: "/watch", label: "your watch list" },
};

/** The page's own shapes, so nothing moves when the rest arrives. That's also why its `main` is `data-late`. The cover and title are often known already. */
export function Waiting({ anime }: { anime?: Anime | undefined }) {
  return (
    <>
      <div className="banner" data-waiting />
      <header>
        <div className="cover art">
          {anime ? <Poster show={{ label: anime.title, cover: { ...anime, large: anime.cover, extraLarge: toLarge(anime.cover) } }} big /> : <span className="poster blank" />}
        </div>
        <div className="words">
          <p className="sr-only" role="status">Loading…</p>
          {anime ? <h1 data-long={anime.title.length > 26 || undefined}>{anime.title}</h1> : <span className="blank line big" />}
          <p className="facts"><span className="blank line" /></p>
          <p className="genres"><span className="blank line" /></p>
          <p className="studio"><span className="blank line" /></p>
          <div className="keep" />
        </div>
      </header>
    </>
  );
}

export function AnimePage({ listed, start }: { listed: Show[]; start: Board }) {
  const params = useSearchParams();
  const id = Number(params.get("id"));
  const from = params.get("from") ?? undefined;
  const studio = from?.startsWith("studio:") ? from.slice(7) : null;
  const back = studio ? { href: studioHref(studio), label: studio } : PLACES[from ?? ""] ?? listed.find(({ href }) => href === `/show/${from}`);
  const { details, failed, retry } = useDetails(id);
  const collection = useCollection(listed, start);
  const { shows, board, find, place, stand, setSeen, isOnWatchList, setWatch } = collection;
  const { bar, takeOut, takeDown } = useTakeOff(collection);

  useEffect(() => {
    if (details) document.title = details.anime.title;
  }, [details]);

  if (!details) {
    return (
      <>
      <SiteNav />
      <main className="manga show" data-late>
        <Link className="back" transitionTypes={["back"]} href={back?.href ?? "/rankings"}>Back to {back?.label ?? "the rankings"}</Link>
        {failed ? (
          <div className="wait" role="status">
            <p>This one didn’t load.</p>
            <button type="button" className="seen" onClick={retry}>Try again</button>
          </div>
        ) : (
          <Waiting anime={recall(id)} />
        )}
      </main>
      </>
    );
  }

  const { anime, coverLarge, facts, synopsis } = details;
  const show = find(anime.id);
  const grading = show && { show, shows, board, place, stand, onTakeDown: () => takeDown(show), onForget: () => takeOut(show) };
  return (
    <>
    <Details
      key={anime.id}
      label={anime.title}
      cover={{ large: anime.cover, extraLarge: coverLarge }}
      facts={facts}
      synopsis={synopsis}
      shows={shows}
      board={board}
      from={from}
      isLate
      back={back}
      foot={grading && <RareActions {...grading} />}
    >
      {grading ? (
        <GradeControl {...grading} />
      ) : (
        <div className="keep">
          <button type="button" className="seen" onClick={() => setSeen([anime], true)}>I’ve seen it</button>
          {isOnWatchList(anime.id) ? (
            <p className="where" role="status">
              On your <Link href="/watch">watch list</Link>. <button type="button" className="quiet" onClick={() => setWatch(anime, false)}>Take it off</button>
            </p>
          ) : (
            <button type="button" className="seen" onClick={() => setWatch(anime, true)}>I want to watch it</button>
          )}
        </div>
      )}
    </Details>
    <UndoBar {...bar} />
    </>
  );
}
