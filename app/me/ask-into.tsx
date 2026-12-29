"use client";

import { animate, spring } from "animejs";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import type { Cover } from "../../lib/board";
import type { Into, Side } from "../../lib/shelf";
import { calm } from "../board/calm";
import { Poster } from "../board/poster";
import { useSaved } from "../saved";
import { setInto } from "../side";
import { SiteNav } from "../site-nav";

/** Asks someone new what they're into, once, before the page that comes next. */
export function IntoGate({ isNew, cover, children }: { isNew: boolean; cover: Cover; children: ReactNode }) {
  const { board, seen, watch, manga } = useSaved();
  // Picks from before they signed in count too.
  return isNew && !manga && !board && seen.length + watch.length === 0 ? <AskInto cover={cover} /> : children;
}

const SAYS: Record<Into, string> = { anime: "Show me anime", manga: "Show me manga", both: "Show me both" };

function AskInto({ cover }: { cover: Cover }) {
  const [picked, setPicked] = useState<Into | null>(null);
  const book = useRef<HTMLDivElement>(null);

  // The book opens, and leans toward the side that's picked.
  useLayoutEffect(() => {
    if (!book.current || calm()) return;
    animate(book.current, { rotateX: [38, 14], scale: [0.86, 1], ease: spring({ stiffness: 130, damping: 16 }) });
  }, []);
  useLayoutEffect(() => {
    if (!book.current || !picked || calm()) return;
    animate(book.current, { rotateY: { anime: 9, manga: -9, both: 0 }[picked], rotateX: 14, scale: 1, ease: spring({ stiffness: 190, damping: 15 }) });
  }, [picked]);

  const page = (side: Side) => (
    <button type="button" className={`leaf ${side}`} aria-pressed={picked === side} onClick={() => setPicked(side)}>
      <span className="picture"><Poster show={{ label: side, cover }} big /></span>
      <b>{side}</b>
    </button>
  );
  return (
    <div className="manga">
      <SiteNav />
      <main className="ask-into" data-pick={picked ?? undefined}>
        <h1>What are you into?</h1>
        <div className="open-book"><div ref={book} className="tilt"><span className="pages" />{page("anime")}{page("manga")}</div></div>
        <button type="button" className="go" aria-pressed={picked === "both"} onClick={() => setPicked("both")}>Both</button>
        <button type="button" className="go start" disabled={!picked} onClick={() => picked && setInto(picked)}>{picked ? SAYS[picked] : "Pick one"}</button>
        <p>You can change this any time in your account menu.</p>
      </main>
    </div>
  );
}
