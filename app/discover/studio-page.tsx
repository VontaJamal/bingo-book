import Link from "next/link";
import { useEffect, useState } from "react";
import type { Board } from "../../lib/board";
import { CATEGORIES, type CategoryId, isHiddenWith } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { Blanks, GRID } from "../browse/blanks";
import { DARK, LIGHT, Loading } from "../browse/browser";
import { useCatalog } from "../browse/use-catalog";
import { usePlace } from "../browse/use-place";
import { useTiles } from "../browse/use-tiles";
import { useCollection } from "../collection";
import { SiteNav } from "../site-nav";
import { UndoBar } from "../undo-bar";

/** A genre keeps loading until there are this many, or this many pages. */
const ENOUGH = 16;
const PAGES = 4;

const GENRES = CATEGORIES.filter(({ id }) => id !== "popular");

/** The genre that was open for each studio, so coming back from a show continues there. */
const opened = new Map<string, CategoryId | null>();

/** Everything one studio made. Shows they've graded stay in, because finding out who made them is the point. Hidden ones don't. */
export function StudioPage({ studio, listed, start }: { studio: string; listed: Show[]; start: Board }) {
  const collection = useCollection(listed, start);
  const { tile, changed, bar } = useTiles(collection, `studio:${studio}`);
  const hiddenBefore = collection.hidden.filter(({ id }) => !changed.has(id));
  const [genre, setGenre] = useState<CategoryId | null>(() => opened.get(studio) ?? null);
  const { anime, page, status, hasMore, loadMore } = useCatalog({ studio });
  const place = usePlace(`studio:${studio}`);

  const showing = anime.filter((one) => (!genre || one.kinds?.includes(genre)) && (changed.has(one.id) || collection.ranked(one.id) || !hiddenBefore.some((other) => isHiddenWith(one, other))));
  const isFilling = genre !== null && hasMore && showing.length < ENOUGH && page < PAGES;

  useEffect(() => void opened.set(studio, genre), [studio, genre]);
  useEffect(() => {
    if (isFilling && status === "ready") loadMore();
  }, [isFilling, status]);
  useEffect(() => {
    document.title = studio;
  }, [studio]);

  return (
    <div className="min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main className="px-5 pt-5" {...place}>
        <Link href="/discover" transitionTypes={["back"]} className={`${LIGHT} mb-5 inline-flex items-center`}>Back to Discover</Link>
        <p className="text-xl font-semibold text-paper/75">Animation studio</p>
        <h1 className="font-poster text-5xl leading-none uppercase sm:text-7xl">{studio}</h1>

        <nav aria-label="Genres" className="sideways -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 py-2 sm:flex-wrap sm:overflow-visible">
          {[{ id: null, name: "Everything" }, ...GENRES].map(({ id, name }) => (
            <button key={name} type="button" aria-pressed={id === genre} className={id === genre ? DARK : LIGHT} onClick={() => setGenre(id)}>{name}</button>
          ))}
        </nav>

        <div className={`${GRID} mt-6`}>
          {showing.map(({ kinds: _, ...anime }) => tile(anime))}
          {status === "loading" && anime.length === 0 && <Blanks />}
        </div>

        <div aria-live="polite" className="mt-6 text-xl font-bold">
          {(status === "loading" || isFilling) && <Loading />}
          {status === "ready" && !isFilling && showing.length === 0 && <p>{anime.length > 0 ? "Nothing like that from this studio." : "Nothing by a studio with that name."}</p>}
          {status === "error" && <p>The shows didn’t load. Check your connection.</p>}
        </div>
        {status === "error" && <button type="button" className={`${LIGHT} mt-3`} onClick={loadMore}>Try again</button>}
        {status === "ready" && !isFilling && hasMore && <button type="button" className={LIGHT} onClick={loadMore}>Show more</button>}
      </main>
      <UndoBar {...bar} />
    </div>
  );
}
