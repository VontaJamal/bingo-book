import { animate, stagger } from "animejs";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Anime, CategoryId } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { calm } from "../board/calm";
import { ShowLink } from "../show-link";
import { SiteNav } from "../site-nav";
import { useCatalog } from "./use-catalog";

const BUTTON = "site-button min-h-12 shrink-0 cursor-pointer px-5 text-xl font-bold whitespace-nowrap disabled:cursor-default disabled:opacity-50";
export const LIGHT = `${BUTTON} bg-white/12 text-paper hover:bg-white/25`;
const DARK = `${BUTTON} bg-paper text-page-dark`;
export const GRID = "grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(148px,1fr))]";

/** What was open on each page, and the show someone left for, so coming back continues there. */
const opened = new Map<string, { category: CategoryId; typed: string; left?: string }>();

function useDebounced(value: string, ms: number): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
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
  /** The line above the covers. */
  lead: (showing: Anime[]) => ReactNode;
}

/** A page of anime by category or by name, without the ones that are on the board. */
export function Browser({ title, categories, ranked, isLeftOut, tile, children, lead }: Props) {
  const before = opened.get(title);
  const [category, setCategory] = useState<CategoryId>(before?.category ?? categories[0]?.id ?? "popular");
  const [typed, setTyped] = useState(before?.typed ?? "");
  const search = useDebounced(typed.trim(), 350);
  const { anime, status, hasMore, loadMore } = useCatalog(search ? { search } : { category });
  const main = useRef<HTMLElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const animated = useRef(0);

  useEffect(() => void opened.set(title, { category, typed }), [title, category, typed]);

  useEffect(() => {
    const left = before?.left;
    if (!left) return;
    const frame = requestAnimationFrame(() => {
      delete before.left;
      main.current?.querySelector(`[data-tile] a[href="${CSS.escape(left)}"]`)?.scrollIntoView({ block: "center", inline: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Only the tiles that just arrived bounce in.
  useEffect(() => {
    const tiles = [...(grid.current?.querySelectorAll("[data-tile]") ?? [])];
    const fresh = tiles.slice(tiles.length > animated.current ? animated.current : 0);
    animated.current = tiles.length;
    if (fresh.length && !calm()) {
      animate(fresh, { y: [36, 0], scale: [0.9, 1], delay: stagger(14), duration: 380, ease: "outBack(1.4)" });
    }
  }, [anime]);

  const showing = anime.filter((one) => !ranked(one.id) && (search || !isLeftOut?.(one)));
  // Someone searching for a show that's on the board should learn that, not find nothing.
  const onBoard = search ? [...new Set(anime.flatMap(({ id }) => ranked(id) ?? []))] : [];

  return (
    <div className="min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main
        ref={main}
        className="px-5 pt-5"
        onClickCapture={(event) => {
          const link = (event.target as Element).closest("[data-tile] a");
          if (link) opened.set(title, { category, typed, left: link.getAttribute("href") ?? "" });
        }}
      >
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

        <nav aria-label="Categories" className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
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

        <div ref={grid} className={GRID}>{showing.map(tile)}</div>

        <div aria-live="polite" className="mt-6 text-xl font-bold">
          {status === "loading" && <p>Loading anime…</p>}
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
