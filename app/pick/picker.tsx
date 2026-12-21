"use client";

import { animate, stagger } from "animejs";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Board } from "../../lib/board";
import { type Anime, CATEGORIES, type CategoryId } from "../../lib/catalog";
import { isPicture } from "../../lib/cover";
import { COLORS } from "../../lib/colors";
import type { Grade } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { calm } from "../board/calm";
import { GradeMark, sayGrade } from "../board/grade-mark";
import { NoCover } from "../board/poster";
import { useCollection } from "../collection";
import { useCatalog } from "./use-catalog";

const BUTTON = "min-h-12 shrink-0 cursor-pointer px-5 font-bold whitespace-nowrap disabled:cursor-default disabled:opacity-50";
const LIGHT = `${BUTTON} bg-white/12 text-paper hover:bg-white/25`;
const DARK = `${BUTTON} bg-paper text-page-dark`;

function useDebounced(value: string, ms: number): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** Where a show already stands, in the corner of its cover. */
function Badge({ grade }: { grade: Grade | undefined }) {
  const [ground, text] = grade ? COLORS[grade] : ["#f3f1ea", "#0b0b0d"];
  return (
    <span className={`absolute top-0 right-0 font-poster leading-tight whitespace-nowrap ${grade ? "px-3 py-1 text-2xl" : "px-2 py-1 text-sm uppercase"}`} style={{ background: ground, color: text }}>
      {grade ? <GradeMark grade={grade} /> : "Mt. Rushmore"}
    </span>
  );
}

interface TileProps {
  anime: Anime;
  isPicked: boolean;
  /** The show it is on the board, once it has a grade or a place on Mt. Rushmore. */
  ranked: { show: Show; grade: Grade | undefined } | undefined;
  onToggle: () => void;
}

/** One anime. Tapping it picks it, and once it's on the board, tapping it opens its page. */
function Tile({ anime, isPicked, ranked, onToggle }: TileProps) {
  const [broken, setBroken] = useState(false);
  const inside = (
    <>
      <span
        className={`relative block w-full aspect-[2/3] overflow-hidden bg-white/10 ${isPicked && !ranked ? "outline-6 outline-sun" : ""}`}
        style={anime.color ? { backgroundColor: anime.color } : undefined}
      >
        {isPicture(anime.cover) && !broken
          ? <img src={anime.cover} alt="" loading="lazy" onError={() => setBroken(true)} className="size-full object-cover" />
          : <NoCover label={anime.title} />}
        {ranked && <Badge grade={ranked.grade} />}
        {isPicked && !ranked && (
          <span className="absolute top-2 right-2 grid size-10 place-items-center rounded-full bg-page-dark">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#ffe45c" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 11.5l5 5L18 6" />
            </svg>
          </span>
        )}
      </span>
      <span className="mt-2 line-clamp-2 leading-snug font-bold group-hover:underline">{anime.title}</span>
    </>
  );
  const className = "group flex min-w-0 cursor-pointer flex-col text-left";
  if (ranked) {
    const place = ranked.grade ? `grade ${sayGrade(ranked.grade)}` : "on Mt. Rushmore";
    return <Link data-tile href={ranked.show.href} aria-label={`${anime.title}, ${place}`} className={className}>{inside}</Link>;
  }
  return (
    <button
      type="button"
      data-tile
      aria-pressed={isPicked}
      onClick={(event) => {
        onToggle();
        if (!calm()) animate(event.currentTarget, { scale: [0.86, 1], duration: 420, ease: "outElastic(1,.5)" });
      }}
      className={className}
    >
      {inside}
    </button>
  );
}

export function Picker({ listed, start }: { listed: Show[]; start: Board }) {
  const [category, setCategory] = useState<CategoryId>("popular");
  const [typed, setTyped] = useState("");
  const search = useDebounced(typed.trim(), 350);
  const { anime, status, hasMore, loadMore } = useCatalog(search ? { search } : { category });
  const { ungraded, find, ranked, setSeen } = useCollection(listed, start);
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

  const open = anime.filter(({ id }) => !ranked(id));
  const allPicked = open.length > 0 && open.every(({ id }) => find(id));

  return (
    <div className="min-h-screen bg-page-dark pt-6 pb-36 font-pick text-paper">
      <main className="px-5 sm:px-[3vw]">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <h1 className="flex-[1_1_300px] font-poster text-5xl leading-none uppercase sm:text-7xl">What have you seen?</h1>
          <label className="flex-[0_1_360px] font-bold max-sm:flex-[1_1_100%]">
            Search
            <input
              type="search"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder="Naruto, Bleach, Haikyu…"
              className="mt-1 block h-[50px] w-full bg-white px-4 text-lg text-page-dark"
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
          {open.length > 0 && (
            <button type="button" className={LIGHT} onClick={() => setSeen(open, !allPicked)}>
              {allPicked ? "Clear these" : "Seen all of these"}
            </button>
          )}
        </div>

        <div ref={grid} className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(148px,1fr))]">
          {anime.map((one) => {
            const isPicked = !!find(one.id);
            return <Tile key={one.id} anime={one} isPicked={isPicked} ranked={ranked(one.id)} onToggle={() => setSeen([one], !isPicked)} />;
          })}
        </div>

        <div aria-live="polite" className="mt-6 text-lg font-bold">
          {status === "loading" && <p>Loading anime…</p>}
          {status === "ready" && anime.length === 0 && <p>Nothing by that name. Try the Japanese or English title.</p>}
          {status === "error" && <p>The shows didn’t load. Check your connection.</p>}
        </div>
        {status === "error" && <button type="button" className={`${LIGHT} mt-3`} onClick={loadMore}>Try again</button>}
        {status === "ready" && hasMore && <button type="button" className={LIGHT} onClick={loadMore}>Show more</button>}

      </main>

      <div aria-live="polite" className="fixed inset-x-0 bottom-0 bg-paper px-5 py-5 text-lg font-bold text-page-dark sm:px-[3vw]">
        {ungraded.length === 0
          ? <>Tap a cover to begin, or <Link href="/board" className="underline underline-offset-4">go to your board</Link>.</>
          : <Link href="/board#new" className={`${BUTTON} inline-flex items-center bg-page-dark text-paper`}>Grade what you picked</Link>}
      </div>
    </div>
  );
}
