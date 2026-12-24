import { animate, spring, stagger } from "animejs";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Anime, CategoryId } from "../../lib/catalog";
import { exactFirst } from "../../lib/search";
import { calm } from "../board/calm";
import { SiteNav } from "../site-nav";
import { Blanks, GRID } from "./blanks";
import { PageSearch } from "./page-search";
import { Arrows, useRoom } from "./sideways";
import { useCatalog } from "./use-catalog";
import { usePlace } from "./use-place";

const BUTTON = "site-button min-h-12 shrink-0 cursor-pointer px-5 text-xl font-bold whitespace-nowrap disabled:cursor-default disabled:opacity-50";
export const LIGHT = `${BUTTON} bg-white/12 text-paper hover:bg-white/25`;
export const DARK = `${BUTTON} bg-paper text-page-dark`;

/** A category, or the page as it opens, with a bit of everything. */
export type Tab = CategoryId | "all";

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
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), 6000);
    return () => clearTimeout(timer);
  }, []);
  return <p>{isSlow ? "Still loading. The catalog is busy, so this can take up to a minute." : "Loading anime…"}</p>;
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

interface CategoriesProps {
  categories: Props["categories"];
  /** Null during a search. */
  open: Tab | null;
  onOpen: (tab: Tab) => void;
}

/** One line of buttons, which scrolls sideways where they don't fit. */
function Categories({ categories, open, onOpen }: CategoriesProps) {
  const row = useRef<HTMLElement>(null);
  const room = useRoom(row);

  // Someone who comes back to a category sees which one it is.
  useLayoutEffect(() => {
    const element = row.current;
    const on = element?.querySelector('[aria-pressed="true"]');
    if (!element || !on) return;
    const { left, right } = on.getBoundingClientRect();
    if (right > element.getBoundingClientRect().right) element.scrollLeft += left - element.getBoundingClientRect().left - 44;
  }, []);

  return (
    <div className="-mx-5 mt-4 flex items-center gap-3">
      <nav ref={row} aria-label="Categories" className="sideways flex min-w-0 flex-1 gap-2 overflow-x-auto px-5 py-2">
        {[{ id: "all" as const, name: "All" }, ...categories].map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={id === open} className={id === open ? DARK : LIGHT} onClick={() => onOpen(id)}>
            {name}
          </button>
        ))}
      </nav>
      <div className="mr-5 empty:hidden"><Arrows row={row} room={room} title="Categories" /></div>
    </div>
  );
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

  const showing = search ? exactFirst(anime, search, (one) => one.title) : anime.filter((one) => !isLeftOut(one, category));

  return (
    <div className="min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main className="px-5 pt-5" {...place}>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <h1 className="flex-[1_1_300px] font-poster text-5xl leading-none uppercase sm:text-7xl">{title}</h1>
          <PageSearch value={typed} onChange={(event) => setTyped(event.target.value)} />
        </div>

        {lead}
        <Categories categories={categories} open={search ? null : tab} onOpen={(id) => { setTab(id); setTyped(""); }} />

        {!search && above?.(tab)}
        {search && <p className="mt-4 text-xl font-bold">Matches for “{search}”</p>}
        {search && alsoFound?.(search)}
        <div ref={grid} className={`${GRID} mt-4`}>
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
