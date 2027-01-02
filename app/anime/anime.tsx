"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import type { Board } from "../../lib/board";
import { type Anime, type AnimeDetails, whenFree } from "../../lib/catalog";
import { toAnime } from "../../lib/seasons";
import { type Show, toLarge } from "../../lib/shows";
import { Poster } from "../board/poster";
import { BestEver, useFavorite } from "../favorite/use-favorite";
import { useBusy } from "../click-feedback";
import { useCollection } from "../collection";
import { Details } from "../show/details";
import { GradeControl, PutUp, RareActions } from "../show/grade-control";
import { useTakeOff } from "../show/use-take-off";
import { HIDDEN } from "../discover/hidden-href";
import { studioHref } from "../discover/studios";
import { askNews } from "../news/latest-news";
import { SiteNav } from "../site-nav";
import { UndoBar } from "../undo-bar";
import { WatchControl } from "../watch/watch-control";
import { showOf } from "../use-seasons";
import { useTabTitle } from "../use-tab-title";
import { BackLink } from "../way-back";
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
    // Another season of the same show changes the page in place.
    setDetails((now) => known ?? (now && showOf(now.anime.id)?.seasons.some((season) => season.id === id) ? now : null));
    setFailed(false);
    if (!known) {
      whenFree(() => loadDetails(id), signal).then((found) => signal.aborted || setDetails(found), () => {
        if (signal.aborted) return;
        setDetails(null);
        setFailed(true);
      });
    }
    return () => controller.abort();
  }, [id, tries]);

  return { details, failed, retry: () => setTries((n) => n + 1) };
}

/** The pages an anime can be opened from, besides a show's own. */
const PLACES: Record<string, { href: string; label: string } | undefined> = {
  discover: { href: "/discover", label: "Discover" },
  watch: { href: "/watch", label: "your watch list" },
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
  const router = useRouter();
  const known = recall(id);
  useBusy(!details && !failed);
  const collection = useCollection(listed, start);
  const { shows, board, find, place, stand, undo, setStatus, hasGrade } = collection;
  const { bar, say, takeOut, takeDown } = useTakeOff(collection);
  const pick = useFavorite(collection, say);

  // Asked along with the details, so the news is there when they are and doesn't push the page down.
  useLayoutEffect(() => {
    askNews().catch(() => {});
  }, []);

  useTabTitle(details && (showOf(details.anime.id)?.name ?? details.anime.title));

  if (!details) {
    return (
      <>
      <SiteNav />
      <main className="manga show" data-late>
        <BackLink className="back" otherwise={back ?? { href: "/rankings", label: "your rankings" }} />
        {failed ? (
          <div className="wait" role="status">
            <p>This one didn’t load.</p>
            <button type="button" className="seen" onClick={retry}>Try again</button>
          </div>
        ) : (
          <Waiting anime={known && { ...known, title: showOf(id)?.name ?? known.title }} />
        )}
      </main>
      </>
    );
  }

  const { coverLarge, facts, synopsis, streams } = details;
  const seasoned = showOf(id);
  // The season someone picked is known before the rest about it is in.
  const season = details.anime.id === id ? undefined : seasoned?.seasons.find((one) => one.id === id);
  const anime = season ? toAnime(season) : details.anime;
  const switchTo = (to: number) => router.replace(`/anime?id=${to}${from ? `&from=${encodeURIComponent(from)}` : ""}`, { scroll: false });
  const show = find(anime.id);
  const grading = show && { show, board, place, stand, onTakeDown: () => takeDown(show), onForget: () => takeOut(show) };
  return (
    <>
    <Details
      key={seasoned?.seasons[0]!.id ?? anime.id}
      id={anime.id}
      label={seasoned?.name ?? anime.title}
      seasoned={seasoned}
      isBusy={season !== undefined}
      cover={{ large: anime.cover, extraLarge: season ? toLarge(anime.cover) : coverLarge }}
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
      {show && <BestEver key={`best ${anime.id}`} show={show} pick={pick} />}
      {grading && <GradeControl key={anime.id} {...grading} />}
      {show && <PutUp key={`up ${anime.id}`} show={show} shows={shows} board={board} place={place} undo={undo} say={say} />}
      {(!grading || hasGrade(anime.id) || collection.episodeOf(anime.id) !== undefined) && (
        <WatchControl anime={anime} total={season ? season.episodes : facts.episodes} seasoned={seasoned} onSeason={switchTo} lists={collection} isAgain={hasGrade(anime.id)} onSeen={() => setStatus([anime], "seen")} />
      )}
    </Details>
    <UndoBar {...bar} />
    </>
  );
}
