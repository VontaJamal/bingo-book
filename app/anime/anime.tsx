"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Board } from "../../lib/board";
import { type AnimeDetails, fetchDetails, whenFree } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { useCollection } from "../collection";
import { Details } from "../show/details";
import { GradeControl, RareActions } from "../show/grade-control";
import { studioHref } from "../discover/studios";
import { SiteNav } from "../site-nav";

function useDetails(id: number) {
  const [details, setDetails] = useState<AnimeDetails | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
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

/** The page's own shapes, so nothing moves when the anime arrives. */
export function Waiting() {
  return (
    <>
      <div className="banner" />
      <header>
        <div className="cover art"><span className="poster blank" /></div>
        <div className="words">
          <p className="sr-only" role="status">Loading…</p>
          <span className="blank line big" />
          <span className="blank line" />
          <span className="blank line" />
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
  const { shows, board, find, place, stand, setSeen, forget, isOnWatchList, setWatch } = useCollection(listed, start);

  useEffect(() => {
    if (details) document.title = details.anime.title;
  }, [details]);

  if (!details) {
    return (
      <>
      <SiteNav />
      <main className="manga show">
        <Link className="back" transitionTypes={["back"]} href={back?.href ?? "/"}>Back to {back?.label ?? "the rankings"}</Link>
        {failed ? (
          <div className="wait" role="status">
            <p>This one didn’t load.</p>
            <button type="button" className="seen" onClick={retry}>Try again</button>
          </div>
        ) : (
          <Waiting />
        )}
      </main>
      </>
    );
  }

  const { anime, coverLarge, facts, synopsis } = details;
  const show = find(anime.id);
  const grading = show && { show, shows, board, place, stand, ...(!listed.some(({ name }) => name === show.name) && { onForget: () => forget(anime.id) }) };
  return (
    <Details
      key={anime.id}
      label={anime.title}
      cover={{ large: anime.cover, extraLarge: coverLarge }}
      facts={facts}
      synopsis={synopsis}
      shows={shows}
      board={board}
      from={from}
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
  );
}
