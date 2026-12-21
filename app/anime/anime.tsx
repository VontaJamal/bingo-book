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

export function AnimePage({ listed, start }: { listed: Show[]; start: Board }) {
  const params = useSearchParams();
  const id = Number(params.get("id"));
  const from = listed.find(({ href }) => href === `/show/${params.get("from")}`);
  const { details, failed, retry } = useDetails(id);
  const { shows, board, find, place, setSeen, forget } = useCollection(listed, start);

  useEffect(() => {
    if (details) document.title = details.anime.title;
  }, [details]);

  if (!details) {
    return (
      <main className="manga show">
        <Link className="back" href={from?.href ?? "/board"}>Back to {from?.label ?? "the board"}</Link>
        <div className="wait" role="status">
          <p>{failed ? "This one didn't load." : "Loading…"}</p>
          {failed && <button type="button" className="seen" onClick={retry}>Try again</button>}
        </div>
      </main>
    );
  }

  const { anime, coverLarge, facts, synopsis } = details;
  const show = find(anime.id);
  const grading = show && { show, shows, board, place, ...(!listed.includes(show) && { onForget: () => forget(anime.id) }) };
  return (
    <Details
      key={anime.id}
      label={anime.title}
      cover={{ large: anime.cover, extraLarge: coverLarge }}
      facts={facts}
      synopsis={synopsis}
      shows={shows}
      board={board}
      from={params.get("from") ?? undefined}
      back={from}
      foot={grading && <RareActions {...grading} />}
    >
      {grading ? (
        <GradeControl {...grading} />
      ) : (
        <button type="button" className="seen" onClick={() => setSeen([anime], true)}>I’ve seen it</button>
      )}
    </Details>
  );
}
