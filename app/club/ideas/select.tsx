"use client";

import { type CSSProperties, type ReactNode, useState } from "react";
import { clubPlace } from "../../../lib/club";
import { GRADES } from "../../../lib/rankings";
import { Poster } from "../../board/poster";
import { Place } from "../../village/place";
import { CLUBS, coverOf } from "./samples";

/** Idea 3: four clubs side by side, like picking a fighter. The one you point at opens up. */
export function Select({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(0);
  return (
    <main className="idea select">
      <div className="say">{children}</div>
      <ul>
        {CLUBS.map((club, i) => {
          const all = clubPlace(club.said.map(({ grade }) => GRADES.indexOf(grade) + 1));
          return (
            <li key={club.club} data-open={i === open || undefined} onPointerEnter={(event) => { if (event.pointerType === "mouse") setOpen(i); }}>
              <div className="pic" style={{ "--at": club.at ?? "50% 22%" } as CSSProperties}><Poster show={coverOf(club)} big /></div>
              <button type="button" aria-expanded={i === open} onClick={() => setOpen(i)} onFocus={() => setOpen(i)}><span className="club-name">{club.club}</span></button>
              <div className="more" inert={i !== open}>
                <p className="show-name">{club.show} {all && <Place place={all} />}</p>
                {club.said.map(({ name, take, isKage }) => <p key={name} className="line"><b>{name}{isKage && <em> Club Kage</em>}</b> {take}</p>)}
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
