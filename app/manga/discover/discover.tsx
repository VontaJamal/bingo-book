"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Anime } from "../../../lib/catalog";
import { MANGA_CATEGORIES, ONE_OF, type MangaCategoryId } from "../../../lib/manga";
import { mangaHref, mangaName } from "../../../lib/shelf";
import type { Status } from "../../../lib/status";
import { UP_NEXT } from "../../../lib/watching";
import { remember } from "../../anime/known";
import { Blanks, GRID } from "../../browse/blanks";
import { LIGHT, Loading, NONE, useDebounced, useSettled } from "../../browse/browser";
import { Categories } from "../../browse/categories";
import { Choose } from "../../browse/choose";
import { PageSearch } from "../../browse/page-search";
import { usePeek } from "../../browse/peek";
import { Sideways } from "../../browse/sideways";
import { Cover, keepNumber, KnownTile, TITLE } from "../../browse/tiles";
import { useCatalog } from "../../browse/use-catalog";
import { usePlace } from "../../browse/use-place";
import { useGrader } from "../../grade/use-grader";
import { OtherSide, useInto } from "../../side";
import { SiteNav } from "../../site-nav";
import { type Undoable, UndoBar } from "../../undo-bar";
import { useMangaCollection } from "../collection";

export const GROUPS: { name: string; ids: readonly MangaCategoryId[] }[] = [
  { name: "Made for", ids: ["shonen", "seinen", "shojo"] },
  { name: "Genres", ids: ["action", "fantasy", "mind-games", "sci-fi", "horror", "sports", "romance", "slice-of-life", "comedy"] },
  { name: "More", ids: ["running", "finished", "popular", "classics"] },
];
export const QUICK: readonly MangaCategoryId[] = ["running", "shonen", "seinen", "shojo", "horror", "romance"];
/** The rows the page opens with. Each is a question to the catalog, which only takes so many a minute. */
export const ROWS: readonly MangaCategoryId[] = ["running", "seinen", "shojo"];
export const ROW = "suggested -mx-(--gutter) -mt-2 grid auto-cols-[31%] grid-flow-col gap-3 overflow-x-auto px-(--gutter) pt-5 pb-3 sm:auto-cols-[200px]";

const nameOf = (id: MangaCategoryId) => MANGA_CATEGORIES.find((one) => one.id === id)!.name;

/** What was open, so coming back from a manga continues there. */
let opened: { picked: readonly MangaCategoryId[]; typed: string } = { picked: [], typed: "" };

/** Every manga in the catalog, to read about or to mark as read. */
export function MangaDiscover() {
  const collection = useMangaCollection();
  const { board, ranked, statusOf, addRead, readTo, want, takeOffList, forget } = collection;
  const list = useInto() === "both" ? "list" : "reading list";
  const [picked, setPicked] = useState(opened.picked);
  const [typed, setTyped] = useState(opened.typed);
  const [last, setLast] = useState<Undoable | null>(null);
  const { gradeOne, dialog } = useGrader(collection, setLast);
  const search = useDebounced(typed.trim(), 350);
  const asked = useSettled(picked);
  const { anime, status, hasMore, loadMore } = useCatalog(search ? { manga: "search", text: search } : { manga: asked.length > 1 ? asked : asked[0] ?? "popular" });
  const place = usePlace("Discover manga");

  useEffect(() => void (opened = { picked, typed }), [picked, typed]);
  // The search button of the menu leads here.
  useEffect(() => {
    if (new URLSearchParams(location.search).has("find")) document.querySelector<HTMLElement>("[data-page-search]")?.focus();
  }, []);

  const choose = (manga: Anime, to: Status | null) => {
    const from = statusOf(manga.id);
    if (to === "seen") return setLast({ text: `${manga.title} is marked as read.`, undo: addRead(manga), next: { text: "Grade it", onClick: () => gradeOne(mangaName(manga.id)) } });
    if (to === "watching") return setLast({ text: from === "wanted" ? "Moved to Reading" : `Added to your ${list}`, undo: readTo(manga, 0) });
    if (to === "wanted") return setLast({ text: from === "watching" ? `Moved to ${UP_NEXT}` : `Added to your ${list}`, undo: want(manga) });
    setLast(from === "seen" ? { text: `${manga.title} isn’t marked as read anymore.`, undo: forget(manga.id) } : { text: `${manga.title} is off your ${list}.`, undo: takeOffList(manga.id) });
  };
  const tile = (manga: Anime) => {
    const show = ranked(manga.id);
    if (show) return <KnownTile key={manga.id} anime={manga} href={show.href} grade={board.four.includes(show.name) ? "four" : board.grades[show.name]} />;
    return <MangaTile key={manga.id} manga={manga} status={statusOf(manga.id)} onChoose={(to) => choose(manga, to)} onGrade={() => gradeOne(mangaName(manga.id))} />;
  };

  return (
    <div className="paper min-h-screen bg-page-dark pb-32 font-pick text-paper">
      <SiteNav />
      <main className="px-(--gutter) pt-5" {...place}>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <div className="top-line flex-[1_1_300px]"><h1 className="page-title">Discover</h1><OtherSide /></div>
          <PageSearch label="Search manga" placeholder="Berserk, One Piece, Nana…" value={typed} onChange={(event) => setTyped(event.target.value)} />
        </div>
        <Categories categories={MANGA_CATEGORIES} groups={GROUPS} quick={QUICK} oneOf={ONE_OF} picked={search ? null : picked} onPick={(next) => { setPicked(next); setTyped(""); }} />

        {!search && asked.length === 0 && (
          <>
            {ROWS.map((id) => <Row key={id} id={id} tile={tile} />)}
            <h2 className="heading mt-7">Popular</h2>
          </>
        )}
        {search && <p className="mt-4 text-xl font-bold">Matches for “{search}”</p>}
        <div className={`${GRID} mt-4`}>
          {anime.map(tile)}
          {status === "loading" && anime.length === 0 && <Blanks />}
        </div>
        <div aria-live="polite" className="mt-6 text-xl font-bold">
          {status === "loading" && <Loading />}
          {status === "ready" && anime.length === 0 && <p>{search ? "Nothing yet. Try the whole name, in Japanese or English." : NONE}</p>}
          {status === "error" && <p>The manga didn’t load. Check your connection.</p>}
        </div>
        {status === "error" && <button type="button" className={`${LIGHT} mt-3`} onClick={loadMore}>Try again</button>}
        {status === "ready" && hasMore && <button type="button" className={LIGHT} onClick={loadMore}>Show more</button>}
      </main>
      {dialog}
      <UndoBar last={last} onDone={() => setLast(null)} />
    </div>
  );
}

export function Row({ id, tile }: { id: MangaCategoryId; tile: (manga: Anime) => React.ReactNode }) {
  const { anime, status } = useCatalog({ manga: id });
  // The page has a message of its own when the catalog can't be reached.
  if (status === "error") return null;
  return <Sideways title={nameOf(id)} className={ROW}>{anime.length > 0 ? anime.map(tile) : <Blanks count={16} />}</Sideways>;
}

/** A manga without a grade. The corner asks where they are with it. */
export function MangaTile({ manga, status, onChoose, onGrade, when, children }: { manga: Anime; status?: Status | undefined; onChoose?: (to: Status | null) => void; onGrade?: () => void; when?: string; children?: React.ReactNode }) {
  const peek = usePeek(manga, true);
  return (
    <div data-tile data-lively className="relative min-w-0">
      <Link href={mangaHref(manga.id)} {...peek.trigger} onClick={() => { peek.close(); remember(manga, mangaHref(manga.id)); }} className="flex flex-col">
        <Cover anime={manga} isMarked={status === "seen"} {...peek.cover} />
        <span className={TITLE}>{keepNumber(manga.title)}</span>
        {when ? <span className="text-lg leading-tight font-bold text-sun">{when}</span> : manga.year && <span className="text-lg leading-tight font-semibold text-paper/70">{manga.year}</span>}
      </Link>
      {onChoose && onGrade && <Choose title={manga.title} status={status} isComing={false} onChoose={onChoose} onGrade={onGrade} />}
      {peek.card}
      {children}
    </div>
  );
}
