"use client";

import Link from "next/link";
import type { Board } from "../../lib/board";
import { CATEGORIES, isPartOf } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { Browser, LIGHT } from "../browse/browser";
import { SeenTile } from "../browse/tiles";
import { useCollection } from "../collection";

/** For adding shows someone has watched. The ones they've graded are done, so they aren't here, and neither are their other seasons. */
export function Picker({ listed, start }: { listed: Show[]; start: Board }) {
  const { ungraded, find, ranked, rankedShows, setSeen } = useCollection(listed, start);

  return (
    <>
      <Browser
        title="What have you seen?"
        categories={CATEGORIES}
        ranked={ranked}
        isLeftOut={(anime) => rankedShows.some((show) => isPartOf(anime, show))}
        tile={(anime) => {
          const isSeen = !!find(anime.id);
          return <SeenTile key={anime.id} anime={anime} isSeen={isSeen} onToggle={() => setSeen([anime], !isSeen)} />;
        }}
        lead={(showing) => {
          const allSeen = showing.length > 0 && showing.every(({ id }) => find(id));
          return (
            <>
              <p>Tap the ones you’ve watched.</p>
              {showing.length > 0 && (
                <button type="button" className={LIGHT} onClick={() => setSeen(showing, !allSeen)}>
                  {allSeen ? "Clear these" : "Seen all of these"}
                </button>
              )}
            </>
          );
        }}
      />
      {ungraded.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 bg-paper px-5 py-4 font-pick text-xl font-bold">
          <Link href="/grade" className="site-button inline-flex min-h-12 items-center bg-page-dark px-6 text-paper">Grade what you picked</Link>
        </div>
      )}
    </>
  );
}
