import { animate, spring, stagger } from "animejs";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Anime, CategoryId } from "../../lib/catalog";
import { calm } from "../board/calm";
import { findByName, useSavedShows } from "../search/saved-shows";
import { oneEach } from "../../lib/seasons";
import { showOf } from "../use-seasons";
import { SIDES, OtherSide, useSide } from "../side";
import { SiteNav } from "../site-nav";
import { Blanks, GRID } from "./blanks";
import { Categories, LIGHT, type Tab } from "./categories";
import { PageSearch } from "./page-search";
import { useCatalog } from "./use-catalog";
import { usePlace } from "./use-place";

export { DARK, LIGHT, type Tab } from "./categories";

/** What was open on each page, so coming back continues there. */
const opened = new Map<string, { tab: Tab; typed: string }>();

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
  const { many } = SIDES[useSide()];
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), 6000);
    return () => clearTimeout(timer);
  }, []);
  return <p>{isSlow ? "Still loading. The catalog is busy, so this can take up to a minute." : `Loading ${many === "shows" ? "anime" : many}…`}</p>;
}

interface Props {
  title: string;
  /** After "All", which is always there. */
  categories: readonly { id: CategoryId; name: string }[];
  /** What to open with. */
  first: Tab;
  /** The category that "All" ends with. */
  last: CategoryId;
  /** Left out of the categories. A search still finds these. */
  isLeftOut: (anime: Anime, category: CategoryId) => boolean;
  tile: (anime: Anime) => ReactNode;
  /** What to do here, under the title. */
  lead: ReactNode;
  /** Shown between the categories and the covers, except during a search. */
  above?: (tab: Tab) => ReactNode;
  /** Shown above what a search found. */
  alsoFound?: (search: string) => ReactNode;
  /** Shown after the covers. */
  after?: (showing: Anime[]) => ReactNode;
}

/** A page of anime by category or by name. */
export function Browser({ title, categories, first, last, isLeftOut, tile, lead, above, alsoFound, after }: Props) {
  const before = opened.get(title);
  // A page that opens with a category is about its covers, so "All" from the last time doesn't count.
  const [tab, setTab] = useState<Tab>(before && (before.tab !== "all" || first === "all") ? before.tab : first);
  const category = tab === "all" ? last : tab;
  const [typed, setTyped] = useState(before?.typed ?? "");
  const search = useDebounced(typed.trim(), 350);
  const { anime, status, hasMore, loadMore } = useCatalog(search ? { search } : { category });
  useSavedShows(search !== "");
  const place = usePlace(title);
  const grid = useRef<HTMLDivElement>(null);
  /** The tiles that have been on screen. Null until the first time there are any to look at. */
  const shown = useRef<WeakSet<Element> | null>(null);

  useEffect(() => void opened.set(title, { tab, typed }), [title, tab, typed]);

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

  const showing = search ? findByName(search, anime) : oneEach(anime.filter((one) => !isLeftOut(one, category)), showOf, "earliest");

  return (
    <div className="min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main className="px-(--gutter) pt-5" {...place}>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <div className="top-line flex-[1_1_300px]"><h1 className="page-title">{title}</h1>{title === "Discover" && <OtherSide />}</div>
          <PageSearch value={typed} onChange={(event) => setTyped(event.target.value)} />
        </div>

        {lead}
        <Categories categories={categories} open={search ? null : tab} onOpen={(id) => { setTab(id); setTyped(""); }} />

        {!search && above?.(tab)}
        {search && <p className="mt-4 text-xl font-bold">Matches for “{search}”</p>}
        {search && alsoFound?.(search)}
        <div ref={grid} className={`${GRID} mt-4`}>
          {showing.map(tile)}
          {status === "loading" && anime.length === 0 && showing.length === 0 && <Blanks />}
        </div>

        <div aria-live="polite" className="mt-6 text-xl font-bold">
          {status === "loading" && <Loading />}
          {status === "ready" && showing.length === 0 && (search || anime.length === 0) && <p>Nothing yet. Try the whole name, in Japanese or English.</p>}
          {status === "ready" && anime.length > 0 && showing.length === 0 && !search && <p>You’ve got everything here already. Try another category.</p>}
          {status === "error" && <p>The shows didn’t load. Check your connection.</p>}
        </div>
        {status === "error" && <button type="button" className={`${LIGHT} mt-3`} onClick={loadMore}>Try again</button>}
        {status === "ready" && (
          <div className="flex flex-wrap gap-3">
            {hasMore && <button type="button" className={LIGHT} onClick={loadMore}>Show more</button>}
            {after?.(showing)}
          </div>
        )}
      </main>
    </div>
  );
}
