"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Board } from "../../lib/board";
import { type Anime, CATEGORIES, isPartOf, NEW_CATEGORIES, sharesTitle } from "../../lib/catalog";
import type { Grade } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { print } from "../board/grade-mark";
import { Blanks } from "../browse/blanks";
import { Browser, DARK, LIGHT } from "../browse/browser";
import { useTiles } from "../browse/use-tiles";
import { useCollection } from "../collection";
import { UndoBar } from "../undo-bar";
import { StudioPage } from "./studio-page";
import { StudioMatches, Studios } from "./studios";
import { useSuggestions } from "./use-suggestions";

const because = (show: Show, grade: Grade | undefined) =>
  grade ? `Because you gave ${show.label} ${/^[SAF]/.test(grade) ? "an" : "a"} ${print(grade)}` : `Because ${show.label} is on your Mt. Rushmore`;

interface Props {
  listed: Show[];
  start: Board;
}

interface FindProps extends Props {
  startsMarking?: boolean;
  /** The page as it's built, before anyone's grades are known. */
  isBlank?: boolean;
}

/** Discover, or everything from one studio when the address names one. With `mark=seen` it opens for marking many. */
export function Discover(props: Props) {
  const params = useSearchParams();
  const studio = params.get("studio");
  const isMarking = params.get("mark") === "seen";
  return studio ? <StudioPage key={studio} studio={studio} {...props} /> : <Find key={String(isMarking)} startsMarking={isMarking} {...props} />;
}

const ROW = "suggested sideways -mx-5 mt-1 grid auto-cols-[31%] grid-flow-col gap-3 overflow-x-auto px-5 pt-2 pb-3 sm:mx-0 sm:auto-cols-[158px] sm:px-0";

/** A place for a row of suggestions. */
const BlankRow = () => (
  <section className="mt-7" aria-hidden="true">
    <span className="blank block h-[2lh] w-80 max-w-full text-2xl leading-tight sm:h-[1lh]" />
    <div className={ROW}><Blanks count={9} /></div>
  </section>
);

/** Every anime they haven't graded, to read about, to put on the watch list or to mark as seen. */
export function Find({ listed, start, startsMarking = false, isBlank = false }: FindProps) {
  const collection = useCollection(listed, start);
  const { shows, board, find, ranked, rankedShows, ungraded, statusOf } = collection;
  const { tile, markAll, changed, setLast, bar } = useTiles(collection, "discover");
  const [isMarking, setIsMarking] = useState(startsMarking);

  const isKnown = ({ id }: Anime) => !changed.has(id) && !!(ranked(id) ?? find(id));
  const { rows: suggestions, coming } = useSuggestions(shows, board, (anime) => isKnown(anime) || rankedShows.some((show) => sharesTitle(anime, show)));

  const toGrade = ungraded.length;
  const gradeThem = { href: "/grade", text: toGrade === 1 ? "Grade it" : "Grade them" };
  const stop = () => {
    setIsMarking(false);
    setLast(toGrade > 0 ? { text: `${toGrade === 1 ? "1 show doesn’t" : `${toGrade} shows don’t`} have a grade yet.`, link: gradeThem } : null);
  };
  const begin = () => {
    setIsMarking(true);
    setLast(null);
  };

  return (
    <>
    <Browser
      title="Discover"
      categories={[...NEW_CATEGORIES, ...CATEGORIES]}
      first={startsMarking ? "popular" : NEW_CATEGORIES[0].id}
      // A new season of something they know is news. An old one isn't.
      isLeftOut={(anime, category) => isKnown(anime) || (!NEW_CATEGORIES.some(({ id }) => id === category) && !changed.has(anime.id) && rankedShows.some((show) => isPartOf(anime, show)))}
      tile={(anime) => tile(anime, isMarking)}
      lead={
        <div className="mt-5 flex min-h-[3.5rem] flex-wrap items-center gap-x-5 gap-y-3 text-xl leading-tight font-semibold">
          <button type="button" className={isMarking ? DARK : LIGHT} aria-pressed={isMarking} onClick={isMarking ? stop : begin}>Mark many as seen</button>
        </div>
      }
      alsoFound={(search) => <StudioMatches search={search} />}
      after={(showing) => isMarking && showing.some(({ id }) => !ranked(id) && !statusOf(id)) && <button type="button" className={LIGHT} onClick={() => markAll(showing)}>Seen all of these</button>}
    >
      {/* Someone who came to add what they've seen gets the covers first. */}
      {!startsMarking && (
        <>
          {Array.from({ length: coming }, (_, i) => <BlankRow key={i} />)}
          {isBlank && coming === 0 && <div className="if-rows"><BlankRow /><BlankRow /><BlankRow /></div>}
          {suggestions.map(({ because: show, anime }) => (
            <section key={show.name} className="mt-7">
              <h2 className="flex min-h-[2lh] items-end text-2xl leading-tight font-bold sm:min-h-[1lh]">{because(show, board.grades[show.name])}</h2>
              <div className={ROW}>{anime.map((one) => tile(one, isMarking))}</div>
            </section>
          ))}
          <Studios rankedShows={rankedShows} />
        </>
      )}
    </Browser>
    {isMarking && (
      <div className="marking font-pick">
        <p role="status">{toGrade === 0 ? "Tap every show you’ve seen." : `${toGrade} to grade`}</p>
        {toGrade > 0 && <Link href={gradeThem.href} className={`${DARK} inline-flex items-center !bg-page-dark !text-paper`}>{gradeThem.text}</Link>}
        <button type="button" className={`${DARK} !bg-page-dark/12 !text-page-dark`} onClick={stop}>Done</button>
      </div>
    )}
    <UndoBar {...bar} />
    </>
  );
}
