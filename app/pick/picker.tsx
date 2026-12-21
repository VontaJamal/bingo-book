"use client";

import { animate, stagger } from "animejs";
import { useEffect, useRef, useState } from "react";
import { type Anime, CATEGORIES, type CategoryId } from "../../lib/catalog";
import { SITE_NAME } from "../../lib/site";
import { useCatalog } from "./use-catalog";
import { useSeen } from "./use-seen";

const BUTTON = "min-h-12 shrink-0 cursor-pointer rounded-xl px-5 font-bold whitespace-nowrap disabled:cursor-default disabled:opacity-50";
const LIGHT = `${BUTTON} bg-white text-navy hover:bg-sun`;
const DARK = `${BUTTON} bg-navy text-white`;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function useDebounced(value: string, ms: number): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

function Tile({ anime, picked, onToggle }: { anime: Anime; picked: boolean; onToggle: () => void }) {
  const [broken, setBroken] = useState(false);
  return (
    <button
      type="button"
      data-tile
      aria-pressed={picked}
      onClick={(event) => {
        onToggle();
        if (!calm()) animate(event.currentTarget, { scale: [0.86, 1], duration: 420, ease: "outElastic(1,.5)" });
      }}
      className="group flex min-w-0 cursor-pointer flex-col text-left"
    >
      <span
        className={`relative block w-full aspect-[2/3] overflow-hidden rounded-[10px] bg-navy ${picked ? "outline-6 outline-sun" : ""}`}
        style={anime.color ? { backgroundColor: anime.color } : undefined}
      >
        {!broken && (
          <img src={anime.cover} alt="" loading="lazy" onError={() => setBroken(true)} className="size-full object-cover" />
        )}
        {picked && (
          <span className="absolute top-2 right-2 grid size-10 place-items-center rounded-full bg-navy">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#ffe45c" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 11.5l5 5L18 6" />
            </svg>
          </span>
        )}
      </span>
      <span className="mt-2 line-clamp-2 leading-snug font-bold group-hover:underline">{anime.title}</span>
    </button>
  );
}

export function Picker() {
  const [category, setCategory] = useState<CategoryId>("popular");
  const [typed, setTyped] = useState("");
  const search = useDebounced(typed.trim(), 350);
  const { anime, status, error, hasMore, loadMore } = useCatalog(search ? { search } : { category });
  const { seen, toggle, setAll } = useSeen();
  const grid = useRef<HTMLDivElement>(null);
  const animated = useRef(0);

  // Only the tiles that just arrived bounce in.
  useEffect(() => {
    const tiles = [...(grid.current?.querySelectorAll("[data-tile]") ?? [])];
    const fresh = tiles.slice(tiles.length > animated.current ? animated.current : 0);
    animated.current = tiles.length;
    if (fresh.length && !calm()) {
      animate(fresh, { y: [36, 0], scale: [0.9, 1], delay: stagger(14), duration: 380, ease: "outBack(1.4)" });
    }
  }, [anime]);

  const allPicked = anime.length > 0 && anime.every((a) => seen.has(a.id));

  return (
    <div className="min-h-screen bg-linear-to-b from-[#2478dc] to-[#8fd3ff] to-[900px] pb-36 font-pick text-navy">
      <header className="px-5 py-5 font-display text-2xl text-white sm:px-[3vw]">{SITE_NAME}</header>

      <main className="px-5 sm:px-[3vw]">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <h1 className="flex-[1_1_300px] font-display text-3xl leading-tight text-white sm:text-5xl">What have you seen?</h1>
          <label className="flex-[0_1_360px] font-bold max-sm:flex-[1_1_100%]">
            Search
            <input
              type="search"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder="Naruto, Bleach, Haikyu…"
              className="mt-1 block h-[50px] w-full rounded-xl bg-white px-4 text-lg"
            />
          </label>
        </div>

        <nav aria-label="Categories" className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {CATEGORIES.map(({ id, name }) => {
            const on = !search && id === category;
            return (
              <button key={id} type="button" aria-pressed={on} className={on ? DARK : LIGHT} onClick={() => { setCategory(id); setTyped(""); }}>
                {name}
              </button>
            );
          })}
        </nav>

        <div className="my-4 flex flex-wrap items-center gap-3">
          <p className="text-lg font-bold">{search ? `Matches for “${search}”` : "Tap the ones you’ve watched."}</p>
          {anime.length > 0 && (
            <button type="button" className={LIGHT} onClick={() => setAll(anime, !allPicked)}>
              {allPicked ? "Clear these" : "Seen all of these"}
            </button>
          )}
        </div>

        <div ref={grid} className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(148px,1fr))]">
          {anime.map((a) => (
            <Tile key={a.id} anime={a} picked={seen.has(a.id)} onToggle={() => toggle(a)} />
          ))}
        </div>

        <div aria-live="polite" className="mt-6 text-lg font-bold">
          {status === "loading" && <p>Loading anime…</p>}
          {status === "ready" && anime.length === 0 && <p>Nothing by that name. Try the Japanese or English title.</p>}
          {status === "error" && <p>{error}</p>}
        </div>
        {status === "error" && <button type="button" className={`${LIGHT} mt-3`} onClick={loadMore}>Try again</button>}
        {status === "ready" && hasMore && <button type="button" className={LIGHT} onClick={loadMore}>Show more</button>}

        <p className="mt-8">Anime data from <a className="underline" href="https://anilist.co">AniList</a></p>
      </main>

      <div aria-live="polite" className="fixed inset-x-0 bottom-0 bg-navy px-5 py-5 text-lg font-bold text-white sm:px-[3vw]">
        {seen.size === 0 ? "Tap a cover to begin." : `${seen.size} picked. Saved on this device.`}
      </div>
    </div>
  );
}
