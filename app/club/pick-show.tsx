import { useState } from "react";
import type { Anime } from "../../lib/catalog";
import type { ClubShow } from "../../lib/club";
import { Poster } from "../board/poster";
import { usePeek } from "../browse/peek";
import { Sideways } from "../browse/sideways";
import { SearchDialog } from "../search/search-dialog";

export const posterOf = ({ title, cover, color }: Pick<ClubShow, "title" | "cover" | "color">) => ({ label: title, cover: { large: cover, extraLarge: cover, color } });
export const sayEpisodes = (episodes: number | null) => (episodes === null ? null : episodes === 1 ? "Movie" : `${episodes} episodes`);

/** For the preview, and for the anime's own page. */
export const toAnime = ({ id, title, cover, color }: ClubShow): Anime => ({ id, title, cover, color, year: null, isSequel: false });

function Choice({ show, isPicked, isBusy, onPick }: { show: ClubShow; isPicked: boolean; isBusy: boolean; onPick: () => void }) {
  const peek = usePeek(toAnime(show), true);
  return (
    <div>
      <button type="button" aria-pressed={isPicked} aria-disabled={isBusy} {...peek.trigger} onClick={() => { peek.close(); if (!isBusy) onPick(); }}>
        <span className="art cover-box" {...peek.cover}><Poster show={posterOf(show)} /></span>
        <span className="name">{show.title}</span>
        <span className="count">{sayEpisodes(show.episodes)}</span>
      </button>
      {peek.card}
    </div>
  );
}

interface Props {
  title: string;
  /** Shows that are one whole season. */
  shows: ClubShow[];
  picked: number[];
  isBusy?: boolean;
  onPick: (show: ClubShow) => void;
}

/** A show to watch together: one season that fits in a week, or anything else by name. */
export function PickShow({ title, shows, picked, isBusy = false, onPick }: Props) {
  const [isSearching, setIsSearching] = useState(false);
  // The server looks up the rest, so here it only has to be recognized.
  const pick = ({ id, title, cover, color }: Anime) => onPick({ id, title, cover, color, episodes: null });

  return (
    <div className="pick-show">
      <Sideways title={title} className="tops">
        {shows.map((show) => <Choice key={show.id} show={show} isPicked={picked.includes(show.id)} isBusy={isBusy} onPick={() => onPick(show)} />)}
      </Sideways>
      <button type="button" className="quiet" disabled={isBusy} onClick={() => setIsSearching(true)}>Search for another show</button>
      {isSearching && <SearchDialog isOpen onClose={() => setIsSearching(false)} to="your club" onPick={pick} />}
    </div>
  );
}
