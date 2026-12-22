"use client";

import { useSearchParams } from "next/navigation";
import type { Board } from "../../lib/board";
import { type Anime, CATEGORIES, NEW_CATEGORIES, sharesTitle } from "../../lib/catalog";
import type { Grade } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { print } from "../board/grade-mark";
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

/** For finding something new, so nothing they've seen is here. */
function Find({ listed, start }: Props) {
  const { shows, board, find, ranked, rankedShows, isOnWatchList, setWatch } = useCollection(listed, start);
  const seenOrRanked = (id: number) => ranked(id) ?? find(id);
  const suggestions = useSuggestions(shows, board, (anime) => !!seenOrRanked(anime.id) || rankedShows.some((show) => sharesTitle(anime, show)));

  const tile = (anime: Anime) => {
    const isOnList = isOnWatchList(anime.id);
    return <FindTile key={anime.id} anime={anime} from="discover" isOnList={isOnList} onToggle={() => setWatch(anime, !isOnList)} />;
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
      {suggestions.map(({ because: show, anime }) => (
        <section key={show.name} className="mt-7">
          <h2 className="text-2xl leading-tight font-bold">{because(show, board.grades[show.name])}</h2>
          <div className="-mx-5 mt-3 grid auto-cols-[31%] grid-flow-col gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:auto-cols-[158px] sm:px-0">
            {anime.map(tile)}
          </div>
        </section>
      ))}
      <Studios rankedShows={rankedShows} />
    </Browser>
  );
}
