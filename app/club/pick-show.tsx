import { lazy, Suspense, useState } from "react";
import type { Anime } from "../../lib/catalog";
import type { ClubShow } from "../../lib/club";
import { mangaHref } from "../../lib/shelf";
import { Glass } from "../search/glass";

const SearchDialog = lazy(async () => ({ default: (await import("../search/search-dialog")).SearchDialog }));
const MangaSearch = lazy(async () => ({ default: (await import("../search/manga-search")).MangaSearch }));

export const posterOf = ({ title, cover, color }: Pick<ClubShow, "title" | "cover" | "color">) => ({ label: title, cover: { large: cover, extraLarge: cover, color } });
/** The page of an anime or a manga. */
export const pageOf = ({ id, isManga }: Pick<ClubShow, "id" | "isManga">) => (isManga ? mangaHref(id) : `/anime?id=${id}&from=village`);
export const sayEpisodes = (episodes: number | null, isManga = false) => (episodes === null ? null : isManga ? `${episodes} chapter${episodes === 1 ? "" : "s"}` : episodes === 1 ? "Movie" : `${episodes} episodes`);

/** For the preview, and for its own page. */
export const toAnime = ({ id, title, cover, color }: Pick<ClubShow, "id" | "title" | "cover" | "color">): Anime => ({ id, title, cover, color, year: null, isSequel: false });

/** Finds a show or a manga for the club. It looks like the search box it opens. */
export function PickShow({ label, isManga, isBusy = false, onPick }: { label: string; isManga: boolean; isBusy?: boolean; onPick: (show: Anime) => void }) {
  const [isSearching, setIsSearching] = useState(false);
  return (
    <div className="pick-show">
      <button type="button" className="box" disabled={isBusy} aria-haspopup="dialog" onClick={() => setIsSearching(true)}><Glass />{label}</button>
      {isSearching && <Suspense fallback={null}>{isManga ? <MangaSearch onClose={() => setIsSearching(false)} to="your club" onPick={onPick} /> : <SearchDialog isOpen onClose={() => setIsSearching(false)} to="your club" onPick={onPick} />}</Suspense>}
    </div>
  );
}
