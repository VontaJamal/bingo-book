"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Board } from "../../lib/board";
import { type AnimeDetails, fetchDetails, whenFree } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { useBoard } from "../board/use-board";
import { useSeen } from "../pick/use-seen";
import { Details } from "../show/details";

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

export function AnimePage({ shows, start }: { shows: Show[]; start: Board }) {
  const params = useSearchParams();
  const id = Number(params.get("id"));
  const from = shows.find(({ slug }) => slug === params.get("from"));
  const back = from && { href: `/show/${from.slug}`, label: from.label };
  const { details, failed, retry } = useDetails(id);
  const { board } = useBoard(start);
  const { seen, toggle } = useSeen();

  useEffect(() => {
    if (details) document.title = details.anime.title;
  }, [details]);

  if (!details) {
    return (
      <main className="manga show">
        <Link className="back" href={back?.href ?? "/board"}>Back to {back?.label ?? "the board"}</Link>
        <div className="wait" role="status">
          <p>{failed ? "This one didn't load." : "Loading…"}</p>
          {failed && <button type="button" className="seen" onClick={retry}>Try again</button>}
        </div>
      </main>
    );
  }

  const { anime, coverLarge, facts, synopsis } = details;
  const isSeen = seen.has(anime.id);
  return (
    <Details
      key={anime.id}
      label={anime.title}
      cover={{ large: anime.cover, extraLarge: coverLarge }}
      facts={facts}
      synopsis={synopsis}
      shows={shows}
      board={board}
      from={from?.slug}
      back={back}
    >
      <button type="button" className="seen" aria-pressed={isSeen} onClick={() => toggle(anime)}>
        {isSeen ? "You've seen it" : "I've seen it"}
      </button>
    </Details>
  );
}
