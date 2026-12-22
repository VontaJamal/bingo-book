import { animate, spring, stagger } from "animejs";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Anime, CategoryId } from "../../lib/catalog";
import { exactFirst } from "../../lib/search";
import type { Show } from "../../lib/shows";
import { calm } from "../board/calm";
import { ShowLink } from "../show-link";
import { SiteNav } from "../site-nav";
import { Blanks, GRID } from "./blanks";
import { useCatalog } from "./use-catalog";
import { usePlace } from "./use-place";

const BUTTON = "site-button min-h-12 shrink-0 cursor-pointer px-5 text-xl font-bold whitespace-nowrap disabled:cursor-default disabled:opacity-50";
export const LIGHT = `${BUTTON} bg-white/12 text-paper hover:bg-white/25`;
export const DARK = `${BUTTON} bg-paper text-page-dark`;

/** What was open on each page, so coming back continues there. */
const opened = new Map<string, { category: CategoryId; typed: string }>();

export function useDebounced(value: string, ms: number): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** AniList only takes so many questions a minute. When it's full, the page asks again by itself. */
export function Loading() {
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), 6000);
    return () => clearTimeout(timer);
  }, []);
  return <p>{isSlow ? "Still loading. The catalog is busy, so this can take up to a minute." : "Loading anime…"}</p>;
}

interface Props {
  title: string;
  categories: readonly { id: CategoryId; name: string }[];
  /** The show on the board that already covers an anime. Those are left out. */
  ranked: (id: number) => Show | undefined;
  /** Also left out of the categories. A search still finds these. */
  isLeftOut?: (anime: Anime) => boolean;
  tile: (anime: Anime) => ReactNode;
  /** Shown above the categories, except during a search. */
  children?: ReactNode;
  /** Shown above what a search found. */
  alsoFound?: (search: string) => ReactNode;
  /** The line above the covers. */
  lead: (showing: Anime[]) => ReactNode;
}

/** A page of anime by category or by name, without the ones that are on the board. */
export function Browser({ title, categories, ranked, isLeftOut, tile, children, alsoFound, lead }: Props) {
  const before = opened.get(title);
  const [category, setCategory] = useState<CategoryId>(before?.category ?? categories[0]?.id ?? "popular");
  const [typed, setTyped] = useState(before?.typed ?? "");
  const search = useDebounced(typed.trim(), 350);
  const { anime, status, hasMore, loadMore } = useCatalog(search ? { search } : { category });
  const place = usePlace(title);
  const grid = useRef<HTMLDivElement>(null);
  /** The tiles that have been on screen. Null until the first time there are any to look at. */
  const shown = useRef<WeakSet<Element> | null>(null);

  useEffect(() => void opened.set(title, { category, typed }), [title, category, typed]);

  // Only the tiles that just arrived bounce in. The ones a page opens with are already in place.
  useLayoutEffect(() => {
    const tiles = [...(grid.current?.querySelectorAll("[data-tile]") ?? [])];
    const isOpening = shown.current === null;
    const before = (shown.current ??= new WeakSet());
    const fresh = tiles.filter((tile) => !before.has(tile));
    for (const tile of fresh) before.add(tile);
    if (fresh.length > 0 && !isOpening && !calm()) {
      animate(fresh, { y: [36, 0], scale: [0.9, 1], delay: stagger(14), ease: spring({ stiffness: 300, damping: 21 }) });
    }
  }, [anime]);

  const kept = anime.filter((one) => !ranked(one.id) && (search || !isLeftOut?.(one)));
  const showing = search ? exactFirst(kept, search, (one) => one.title) : kept;
  // Someone searching for a show that's on the board should learn that, not find nothing.
  const onBoard = search ? [...new Set(anime.flatMap(({ id }) => ranked(id) ?? []))] : [];

  return (
    <div className="min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main className="px-5 pt-5" {...place}>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <h1 className="flex-[1_1_300px] font-poster text-5xl leading-none uppercase sm:text-7xl">{title}</h1>
          <label className="flex-[0_1_360px] text-lg font-bold max-sm:flex-[1_1_100%]">
            Search
            <input
              type="search"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder="Naruto, Bleach, Haikyu…"
              className="mt-1 block h-[50px] w-full bg-white px-4 text-xl text-page-dark"
            />
          </label>
        </div>

        {!search && children}

        <nav aria-label="Categories" className="sideways -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 py-2 sm:flex-wrap sm:overflow-visible">
          {categories.map(({ id, name }) => {
            const on = !search && id === category;
            return (
              <button key={id} type="button" aria-pressed={on} className={on ? DARK : LIGHT} onClick={() => { setCategory(id); setTyped(""); }}>
                {name}
              </button>
            );
          })}
        </nav>

        <div className="my-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xl font-bold">
          {search ? <p>Matches for “{search}”</p> : lead(showing)}
          {onBoard.length > 0 && (
            <p className="font-semibold text-paper/75">
              Already in your rankings:{" "}
              {onBoard.map((show, i) => (
                <span key={show.name}>{i > 0 && ", "}<ShowLink show={show} className="text-paper underline underline-offset-4" /></span>
              ))}
            </p>
          )}
        </div>

        {search && alsoFound?.(search)}
        <div ref={grid} className={GRID}>
          {showing.map(tile)}
          {status === "loading" && anime.length === 0 && <Blanks />}
        </div>

        <div aria-live="polite" className="mt-6 text-xl font-bold">
          {status === "loading" && <Loading />}
          {status === "ready" && anime.length === 0 && <p>Nothing by that name. Try the Japanese or English title.</p>}
          {status === "ready" && anime.length > 0 && showing.length === 0 && !search && <p>You’ve got everything here already. Try another category.</p>}
          {status === "error" && <p>The shows didn’t load. Check your connection.</p>}
        </div>
        {status === "error" && <button type="button" className={`${LIGHT} mt-3`} onClick={loadMore}>Try again</button>}
        {status === "ready" && hasMore && <button type="button" className={LIGHT} onClick={loadMore}>Show more</button>}
      </main>
    </div>
  );
}
