import Link from "next/link";
import { useEffect, useState } from "react";
import type { Board } from "../../lib/board";
import type { Show } from "../../lib/shows";
import { tabTitle } from "../../lib/site";
import { GRID } from "../browse/blanks";
import { LIGHT } from "../browse/browser";
import { FindTile } from "../browse/tiles";
import { usePlace } from "../browse/use-place";
import { useCollection } from "../collection";
import { SiteNav } from "../site-nav";
import { type Undoable, UndoBar } from "../undo-bar";

/** Everything someone has hidden, to bring back what they changed their mind about. */
export function Hidden({ listed, start }: { listed: Show[]; start: Board }) {
  const { hidden, setStatus } = useCollection(listed, start);
  const [last, setLast] = useState<Undoable | null>(null);
  const place = usePlace("hidden");
  useEffect(() => {
    document.title = tabTitle("Hidden shows");
  }, []);

  return (
    <div className="min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main className="px-(--gutter) pt-5" {...place}>
        <Link href="/discover" transitionTypes={["back"]} className={`${LIGHT} mb-5 inline-flex items-center`}>Back to Discover</Link>
        <h1 className="page-title">Hidden shows</h1>
        <p className="mt-5 text-xl font-semibold">
          {hidden.length === 0 ? "Nothing is hidden. To hide a show, tap + on its cover, then Hide." : "These and their other seasons aren’t suggested to you. Only you can see this list."}
        </p>
        <div className={`${GRID} mt-6`}>
          {hidden.map((anime) => (
            <FindTile key={anime.id} anime={anime} from="hidden">
              <button
                type="button"
                className="min-h-11 cursor-pointer text-left text-lg font-semibold underline underline-offset-4"
                aria-label={`Unhide ${anime.title}`}
                onClick={() => setLast({ text: `${anime.title} isn’t hidden anymore.`, undo: setStatus([anime], null) })}
              >
                Unhide
              </button>
            </FindTile>
          ))}
        </div>
      </main>
      <UndoBar last={last} onDone={() => setLast(null)} />
    </div>
  );
}
