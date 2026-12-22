import Link from "next/link";
import { useEffect, useState } from "react";
import type { Board } from "../../lib/board";
import { type Anime, CATEGORIES, type CategoryId } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { Blanks, GRID } from "../browse/blanks";
import { DARK, LIGHT, Loading } from "../browse/browser";
import { FindTile, KnownTile } from "../browse/tiles";
import { useCatalog } from "../browse/use-catalog";
import { usePlace } from "../browse/use-place";
import { useCollection } from "../collection";
import { SiteNav } from "../site-nav";

/** A genre keeps loading until there are this many, or this many pages. */
const ENOUGH = 16;
const PAGES = 4;

const GENRES = CATEGORIES.filter(({ id }) => id !== "popular");

/** The genre that was open for each studio, so coming back from a show continues there. */
const opened = new Map<string, CategoryId | null>();

/** Everything one studio made. Shows they've graded stay in, because finding out who made them is the point. */
export function StudioPage({ studio, listed, start }: { studio: string; listed: Show[]; start: Board }) {
  const { board, find, ranked, isOnWatchList, episodeOf, setWatch } = useCollection(listed, start);
  const [genre, setGenre] = useState<CategoryId | null>(() => opened.get(studio) ?? null);
  const { anime, page, status, hasMore, loadMore } = useCatalog({ studio });
  const place = usePlace(`studio:${studio}`);

  const showing = genre ? anime.filter(({ kinds }) => kinds?.includes(genre)) : anime;
  const isFilling = genre !== null && hasMore && showing.length < ENOUGH && page < PAGES;

  useEffect(() => void opened.set(studio, genre), [studio, genre]);
  useEffect(() => {
    if (isFilling && status === "ready") loadMore();
  }, [isFilling, status]);
  useEffect(() => {
    document.title = studio;
  }, [studio]);

  const tile = ({ kinds: _, ...one }: Anime) => {
    const show = ranked(one.id) ?? find(one.id);
    if (show) return <KnownTile key={one.id} anime={one} href={show.href} grade={board.four.includes(show.name) ? "four" : board.grades[show.name]} />;
    const isOnList = isOnWatchList(one.id);
    return <FindTile key={one.id} anime={one} from={`studio:${studio}`} isOnList={isOnList} isStarted={episodeOf(one.id) !== undefined} onToggle={() => setWatch(one, !isOnList)} />;
  };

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
          {showing.map(tile)}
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
    </div>
  );
}
