"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import type { Board } from "../../lib/board";
import { type Anime, type AnimeDetails, whenFree } from "../../lib/catalog";
import { type Show, toLarge } from "../../lib/shows";
import { Poster } from "../board/poster";
import { BestEver, useFavorite } from "../favorite/use-favorite";
import { useBusy } from "../click-feedback";
import { useCollection } from "../collection";
import { Details } from "../show/details";
import { GradeControl, RareActions } from "../show/grade-control";
import { useTakeOff } from "../show/use-take-off";
import { HIDDEN } from "../discover/hidden-href";
import { studioHref } from "../discover/studios";
import { askNews } from "../news/latest-news";
import { SiteNav } from "../site-nav";
import { UndoBar } from "../undo-bar";
import { WatchControl } from "../watch/watch-control";
import { detailsOf, loadDetails, recall } from "./known";

function useDetails(id: number) {
  const [details, setDetails] = useState<AnimeDetails | null>(() => detailsOf(id) ?? null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  // A layout effect, so it asks while the slash is still passing.
  useLayoutEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const known = detailsOf(id) ?? null;
    setDetails(known);
    setFailed(false);
    if (!known) whenFree(() => loadDetails(id), signal).then((found) => signal.aborted || setDetails(found), () => signal.aborted || setFailed(true));
    return () => controller.abort();
  }, [id, tries]);

  return { details, failed, retry: () => setTries((n) => n + 1) };
}

/** The pages an anime can be opened from, besides a show's own. */
const PLACES: Record<string, { href: string; label: string } | undefined> = {
  discover: { href: "/discover", label: "Discover" },
  watch: { href: "/watch", label: "watch list" },
  hidden: { href: HIDDEN.href, label: "hidden shows" },
  village: { href: "/village", label: "the Village" },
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
          <div className="streams" />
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
  useBusy(!details && !failed);
  const collection = useCollection(listed, start);
  const { shows, board, find, place, stand, setStatus, hasGrade } = collection;
  const { bar, say, takeOut, takeDown } = useTakeOff(collection);
  const pick = useFavorite(collection, say);

  // Asked along with the details, so the news is there when they are and doesn't push the page down.
  useLayoutEffect(() => {
    askNews().catch(() => {});
  }, []);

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

  const { anime, coverLarge, facts, synopsis, streams } = details;
  const show = find(anime.id);
  const grading = show && { show, shows, board, place, stand, onTakeDown: () => takeDown(show), onForget: () => takeOut(show) };
  return (
    <>
    <Details
      key={anime.id}
      id={anime.id}
      label={anime.title}
      cover={{ large: anime.cover, extraLarge: coverLarge }}
      facts={facts}
      synopsis={synopsis}
      streams={streams}
      shows={shows}
      board={board}
      from={from}
      isLate
      back={back}
      foot={grading && <><RareActions {...grading} pick={pick} />{pick.dialog}</>}
    >
      {show && <BestEver show={show} pick={pick} />}
      {grading && <GradeControl {...grading} />}
      {(!grading || hasGrade(anime.id) || collection.episodeOf(anime.id) !== undefined) && (
        <WatchControl anime={anime} total={facts.episodes} lists={collection} back={back} isAgain={hasGrade(anime.id)} onSeen={() => setStatus([anime], "seen")} />
      )}
    </Details>
    <UndoBar {...bar} />
    </>
  );
}
