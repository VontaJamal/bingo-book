"use client";

import { useState } from "react";
import { usePlace } from "../../browse/use-place";
import { ListName } from "../../side";
import { SiteNav } from "../../site-nav";
import { type Undoable, UndoBar } from "../../undo-bar";
import { MangaReading, MangaWanted } from "./reading";

/** What someone is reading and wants to read. Someone into both has this on one page with their anime, at /watch. */
export function ReadingList() {
  const [last, setLast] = useState<Undoable | null>(null);
  const place = usePlace("reading");
  return (
    <div className="paper min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main {...place} className="px-(--gutter) pt-5">
        <h1 className="page-title"><ListName side="manga" /></h1>
        <MangaReading onLast={setLast} />
        <MangaWanted onLast={setLast} />
      </main>
      <UndoBar last={last} onDone={() => setLast(null)} />
    </div>
  );
}
