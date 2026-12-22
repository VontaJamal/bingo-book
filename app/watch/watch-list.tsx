"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Board } from "../../lib/board";
import type { Show } from "../../lib/shows";
import { GRID } from "../browse/browser";
import { FindTile } from "../browse/tiles";
import { useCollection } from "../collection";
import { SiteNav } from "../site-nav";
import { type Undoable, UndoBar } from "../undo-bar";

const SMALL = "min-h-11 cursor-pointer text-lg font-semibold underline underline-offset-4";

/** What someone wants to watch, newest first. */
export function WatchList({ listed, start }: { listed: Show[]; start: Board }) {
  const { watchList, setWatch, setSeen } = useCollection(listed, start);
  const [last, setLast] = useState<Undoable | null>(null);
  const router = useRouter();

  return (
    <div className="min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main className="px-5 pt-5">
        <h1 className="font-poster text-5xl leading-none uppercase sm:text-7xl">Watch list</h1>
        {watchList.length === 0 ? (
          <div className="mt-8 text-xl font-semibold">
            <p>Shows you want to watch go here.</p>
            <Link href="/discover" className="site-button mt-4 inline-flex min-h-12 items-center bg-paper px-6 font-bold text-page-dark">Find something on Discover</Link>
          </div>
        ) : (
          <div className={`${GRID} mt-6`}>
            {watchList.map((anime) => (
              <FindTile key={anime.id} anime={anime} from="watch">
                <span className="flex flex-wrap gap-x-4">
                  <button
                    type="button"
                    className={SMALL}
                    onClick={() => {
                      setSeen([anime], true);
                      router.push(`/anime?id=${anime.id}&from=watch`); // its page asks for the grade
                    }}
                  >
                    I’ve seen it
                  </button>
                  <button
                    type="button"
                    className={`${SMALL} text-paper/70`}
                    onClick={() => {
                      setWatch(anime, false);
                      setLast({ text: `${anime.title} is off your watch list.`, undo: () => setWatch(anime, true) });
                    }}
                  >
                    Take it off
                  </button>
                </span>
              </FindTile>
            ))}
          </div>
        )}
      </main>
      <UndoBar last={last} onDone={() => setLast(null)} />
    </div>
  );
}
