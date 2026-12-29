import { lazy, Suspense, useState } from "react";
import type { Anime } from "../../lib/catalog";
import type { ClubShow } from "../../lib/club";
import { Glass } from "../search/glass";

const SearchDialog = lazy(async () => ({ default: (await import("../search/search-dialog")).SearchDialog }));

export const posterOf = ({ title, cover, color }: Pick<ClubShow, "title" | "cover" | "color">) => ({ label: title, cover: { large: cover, extraLarge: cover, color } });
export const sayEpisodes = (episodes: number | null) => (episodes === null ? null : episodes === 1 ? "Movie" : `${episodes} episodes`);

/** For the preview, and for the anime's own page. */
export const toAnime = ({ id, title, cover, color }: ClubShow): Anime => ({ id, title, cover, color, year: null, isSequel: false });

/** Finds a show for the club. It looks like the search box it opens. */
export function PickShow({ label, isBusy = false, onPick }: { label: string; isBusy?: boolean; onPick: (show: Anime) => void }) {
  const [isSearching, setIsSearching] = useState(false);
  return (
    <div className="pick-show">
      <button type="button" className="box" disabled={isBusy} aria-haspopup="dialog" onClick={() => setIsSearching(true)}><Glass />{label}</button>
      {isSearching && <Suspense fallback={null}><SearchDialog isOpen onClose={() => setIsSearching(false)} to="your club" onPick={onPick} /></Suspense>}
    </div>
  );
}
