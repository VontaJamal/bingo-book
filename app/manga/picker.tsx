import { useState } from "react";
import type { Anime } from "../../lib/catalog";
import { MANGA_CATEGORIES, type MangaCategoryId } from "../../lib/manga";
import { mangaName } from "../../lib/shelf";
import type { Point } from "../../lib/grade-pad";
import { Blanks, GRID } from "../browse/blanks";
import { LIGHT, Loading, useDebounced } from "../browse/browser";
import { Categories } from "../browse/categories";
import { PageSearch } from "../browse/page-search";
import { Sideways } from "../browse/sideways";
import { Cover, keepNumber, TITLE } from "../browse/tiles";
import { useCatalog } from "../browse/use-catalog";
import type { useMangaCollection } from "./collection";
import { GROUPS, QUICK, ROW, Row, ROWS } from "./discover/discover";

/** Covers to tap until there are four on Mt. Rushmore. What they've read already comes first. */
export function Picker({ collection, onArrive }: { collection: ReturnType<typeof useMangaCollection>; onArrive: (name: string, label: string, at: Point, undo: () => void) => void }) {
  const { board, putUp, shows } = collection;
  const [tab, setTab] = useState<MangaCategoryId | "all">("all");
  const [typed, setTyped] = useState("");
  const search = useDebounced(typed.trim(), 350);
  const { anime, status, hasMore, loadMore } = useCatalog(search ? { manga: "search", text: search } : { manga: tab === "all" ? "popular" : tab });
  const isUp = ({ id }: { id: number }) => board.four.includes(mangaName(id));
  const mine = search || tab !== "all" ? [] : shows.flatMap(({ id, label, cover }): Anime[] => (id !== null && cover ? [{ id, title: label, cover: cover.large, color: cover.color, year: null, isSequel: false }] : []));
  const free = mine.filter((one) => !isUp(one));
  const showing = anime.filter((one) => !isUp(one));

  const pick = (manga: Anime, tile: Element) => {
    const { left, top, width, height } = (tile.querySelector(".cover-box") ?? tile).getBoundingClientRect();
    onArrive(mangaName(manga.id), manga.title, { x: left + width / 2, y: top + height / 2 }, putUp(manga));
  };

  const tile = (one: Anime) => !isUp(one) && (
    <button key={one.id} type="button" data-tile data-lively className="flex min-w-0 cursor-pointer flex-col text-left" aria-label={`Put ${one.title} on Mt. Rushmore`} onClick={({ currentTarget }) => pick(one, currentTarget)}>
      <Cover anime={one} />
      <span className={TITLE}>{keepNumber(one.title)}</span>
    </button>
  );

  return (
    <div className="picker font-pick">
      <p className="lead">Tap the four manga you’d put above all the others.</p>
      <PageSearch label="Search manga" placeholder="Berserk, One Piece, Nana…" value={typed} onChange={(event) => setTyped(event.target.value)} />
      <Categories categories={MANGA_CATEGORIES} groups={GROUPS} quick={QUICK} open={search ? null : tab} onOpen={(id) => { setTab(id); setTyped(""); }} />
      {free.length > 0 && <Sideways title="You’ve read these" className={ROW}>{free.map(tile)}</Sideways>}
      {!search && tab === "all" && <>{ROWS.map((id) => <Row key={id} id={id} tile={tile} />)}<h2 className="heading mt-7">Popular</h2></>}
      <div className={`${GRID} mt-4`}>
        {showing.map(tile)}
        {status === "loading" && showing.length === 0 && <Blanks />}
      </div>
      <div aria-live="polite" className="mt-6 text-xl font-bold">
        {status === "loading" && <Loading />}
        {status === "ready" && showing.length === 0 && <p>Nothing yet. Try the whole name, in Japanese or English.</p>}
        {status === "error" && <p>The manga didn’t load. Check your connection.</p>}
      </div>
      {status === "error" && <button type="button" className={`${LIGHT} mt-3`} onClick={loadMore}>Try again</button>}
      {status === "ready" && hasMore && <button type="button" className={LIGHT} onClick={loadMore}>Show more</button>}
    </div>
  );
}
