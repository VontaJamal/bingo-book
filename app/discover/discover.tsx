"use client";

import { useSearchParams } from "next/navigation";
import type { Board } from "../../lib/board";
import { type Anime, CATEGORIES, NEW_CATEGORIES, sharesTitle } from "../../lib/catalog";
import type { Grade } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { print } from "../board/grade-mark";
import { Blanks } from "../browse/blanks";
import { Browser } from "../browse/browser";
import { FindTile } from "../browse/tiles";
import { useCollection } from "../collection";
import { StudioPage } from "./studio-page";
import { StudioMatches, Studios } from "./studios";
import { useSuggestions } from "./use-suggestions";

const because = (show: Show, grade: Grade | undefined) =>
  grade ? `Because you gave ${show.label} ${/^[SAF]/.test(grade) ? "an" : "a"} ${print(grade)}` : `Because ${show.label} is on your Mt. Rushmore`;

interface Props {
  listed: Show[];
  start: Board;
}

/** Discover, or everything from one studio when the address names one. */
export function Discover(props: Props) {
  const studio = useSearchParams().get("studio");
  return studio ? <StudioPage key={studio} studio={studio} {...props} /> : <Find {...props} />;
}

const ROW = "suggested sideways -mx-5 mt-1 grid auto-cols-[31%] grid-flow-col gap-3 overflow-x-auto px-5 pt-2 pb-3 sm:mx-0 sm:auto-cols-[158px] sm:px-0";

/** For finding something new, so nothing they've seen is here. */
function Find({ listed, start }: Props) {
  const { shows, board, find, ranked, rankedShows, isOnWatchList, episodeOf, setWatch } = useCollection(listed, start);
  const seenOrRanked = (id: number) => ranked(id) ?? find(id);
  const { rows: suggestions, coming } = useSuggestions(shows, board, (anime) => !!seenOrRanked(anime.id) || rankedShows.some((show) => sharesTitle(anime, show)));

  const tile = (anime: Anime) => {
    const isOnList = isOnWatchList(anime.id);
    return <FindTile key={anime.id} anime={anime} from="discover" isOnList={isOnList} isStarted={episodeOf(anime.id) !== undefined} onToggle={() => setWatch(anime, !isOnList)} />;
  };

  return (
    <Browser
      title="Discover"
      categories={[...NEW_CATEGORIES, ...CATEGORIES]}
      ranked={seenOrRanked}
      tile={tile}
      alsoFound={(search) => <StudioMatches search={search} />}
      lead={() => <p>Tap + to put a show on your watch list.</p>}
    >
      {Array.from({ length: coming }, (_, i) => (
        <section key={i} className="mt-7" aria-hidden="true">
          <span className="blank block h-[2lh] w-80 max-w-full text-2xl leading-tight sm:h-[1lh]" />
          <div className={ROW}><Blanks count={9} /></div>
        </section>
      ))}
      {suggestions.map(({ because: show, anime }) => (
        <section key={show.name} className="mt-7">
          <h2 className="flex min-h-[2lh] items-end text-2xl leading-tight font-bold sm:min-h-[1lh]">{because(show, board.grades[show.name])}</h2>
          <div className={ROW}>{anime.map(tile)}</div>
        </section>
      ))}
      <Studios rankedShows={rankedShows} />
    </Browser>
  );
}
