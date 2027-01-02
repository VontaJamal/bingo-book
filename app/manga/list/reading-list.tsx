"use client";

import "../../watch/watch.css";
import { useState } from "react";
import { SHOWS, START } from "../../../lib/shows";
import { usePlace } from "../../browse/use-place";
import { useCollection } from "../../collection";
import { ListName } from "../../side";
import { SiteNav } from "../../site-nav";
import { type Undoable, UndoBar } from "../../undo-bar";
import { MangaPicks, useClubPicks } from "../../watch/club-picks";
import { useIsHere } from "../../use-is-here";
import { MangaReading, MangaWanted, SMALL } from "./reading";

/** What someone is reading and wants to read. Someone into both has this on one page with their anime, at /watch. */
export function ReadingList() {
  const [last, setLast] = useState<Undoable | null>(null);
  const place = usePlace("reading");
  const isHere = useIsHere();
  const picks = useClubPicks(useCollection(SHOWS, START)).filter(({ show }) => show.isManga);
  return (
    <div className="paper min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main {...place} className="px-(--gutter) pt-5">
        <h1 className="page-title"><ListName side="manga" /></h1>
        {isHere && <MangaPicks picks={picks} heading="heading" small={SMALL} onChange={setLast} />}
        <MangaReading onLast={setLast} picks={picks} />
        <MangaWanted onLast={setLast} picks={picks} />
      </main>
      <UndoBar last={last} onDone={() => setLast(null)} />
    </div>
  );
}
