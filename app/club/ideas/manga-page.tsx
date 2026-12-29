"use client";

import type { ReactNode } from "react";
import { GRADES } from "../../../lib/rankings";
import { Poster } from "../../board/poster";
import { Place } from "../../village/place";
import { coverOf, DEATH_NOTE, NEXT } from "./samples";

const [juno, dre, mika] = DEATH_NOTE.said;

/** Idea 2: a club's whole story as one manga page. */
export function MangaPage({ children }: { children: ReactNode }) {
  const bubble = (one: typeof juno, className: string) => one && (
    <figure className={`bubble ${className}`}>
      <blockquote>{one.take}</blockquote>
      <figcaption>{one.name}<Place place={GRADES.indexOf(one.grade) + 1} /></figcaption>
    </figure>
  );
  return (
    <main className="idea page">
      <div className="panel opening">{children}</div>
      <div className="panel pick"><Poster show={coverOf(DEATH_NOTE)} big /><p className="caption">Juno, the Club Kage, picks a show.</p></div>
      <div className="panel until"><p className="caption">Same last day for everyone.</p><p className="boom">Sunday<br />11:59 PM</p><p className="caption low">In your time zone.</p></div>
      <div className="panel argue">
        <Poster show={coverOf(DEATH_NOTE)} big />
        <p className="caption">Grade it, and you see what they said.</p>
        {bubble(juno, "one")}{bubble(dre, "two")}{bubble(mika, "three")}
      </div>
      <div className="panel next">
        <p className="caption">Then vote on the next one.</p>
        <ul>{NEXT.map(({ show, cover, votes }) => <li key={show}><span className="pic"><Poster show={coverOf({ show, cover })} big /></span><b>{votes === 1 ? "1 vote" : `${votes} votes`}</b></li>)}</ul>
      </div>
    </main>
  );
}
