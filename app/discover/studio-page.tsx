import { useEffect, useState } from "react";
import type { Board } from "../../lib/board";
import { CATEGORIES, type CategoryId, isHiddenWith } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { tabTitle } from "../../lib/site";
import { Blanks, GRID } from "../browse/blanks";
import { LIGHT, Loading } from "../browse/browser";
import { Categories } from "../browse/categories";
import { useCatalog } from "../browse/use-catalog";
import { usePlace } from "../browse/use-place";
import { useTiles } from "../browse/use-tiles";
import { useCollection } from "../collection";
import { SiteNav } from "../site-nav";
import { UndoBar } from "../undo-bar";
import { BackLink } from "../way-back";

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
    document.title = tabTitle(studio);
  }, [studio]);

  return (
    <div className="min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main className="px-(--gutter) pt-5" {...place}>
        <BackLink className={`${LIGHT} mb-5 inline-flex items-center`} otherwise={{ href: "/discover", label: "Discover" }} />
        <p className="text-xl font-semibold text-paper/75">Animation studio</p>
        <h1 className="page-title">{studio}</h1>

        <Categories categories={GENRES} open={genre ?? "all"} onOpen={(tab) => setGenre(tab === "all" ? null : tab)} />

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
