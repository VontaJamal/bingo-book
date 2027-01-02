"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Board } from "../../lib/board";
import { type Anime, CATEGORIES, type CategoryId, isHiddenWith, isPartOf, NEW_CATEGORIES, sharesTitle } from "../../lib/catalog";
import { sayCategories } from "../../lib/pick-categories";
import { ROWS } from "../../lib/rows";
import type { Show } from "../../lib/shows";
import { Blanks } from "../browse/blanks";
import { Browser, DARK, LIGHT } from "../browse/browser";
import { Sideways } from "../browse/sideways";
import { useTiles } from "../browse/use-tiles";
import { readyRun } from "../grade/use-grader";
import { useCollection } from "../collection";
import { isSameShow } from "../use-seasons";
import { UndoBar } from "../undo-bar";
import { useTabTitle } from "../use-tab-title";
import { because } from "./because";
import { ComingSoon } from "./coming-soon";
import { Hidden } from "./hidden";
import { HIDDEN } from "./hidden-href";
import { StudioPage } from "./studio-page";
import { StudioMatches, Studios } from "./studios";
import { TypeRow } from "./type-row";
import { useSuggestions } from "./use-suggestions";

interface Props {
  listed: Show[];
  start: Board;
}

interface FindProps extends Props {
  startsMarking?: boolean;
  /** The page as it's built, before anyone's grades are known. */
  isBlank?: boolean;
}

/** Discover, everything from one studio when the address names one, or what they've hidden. With `mark=seen` it opens for marking many. */
export function Discover(props: Props) {
  const params = useSearchParams();
  const studio = params.get("studio");
  const isMarking = params.get("mark") === "seen";
  if (params.get("show") === "hidden") return <Hidden {...props} />;
  return studio ? <StudioPage key={studio} studio={studio} {...props} /> : <Find key={String(isMarking)} startsMarking={isMarking} {...props} />;
}

const ROW = "suggested -mx-(--gutter) -mt-2 grid auto-cols-[31%] grid-flow-col gap-3 overflow-x-auto px-(--gutter) pt-5 pb-3 sm:auto-cols-[200px]";

const ALL = [...NEW_CATEGORIES, ...CATEGORIES];
/** These aren't about what a show is, so what's coming isn't split up by them. */
const NOT_A_KIND: readonly CategoryId[] = ["airing", "popular", "classics"];
const HEADING = "heading mt-7";

/** A place for a row of suggestions. */
const BlankRow = () => (
  <section className="mt-7" aria-hidden="true">
    <span className="flex min-h-[3.75rem] items-end sm:min-h-12"><span className="blank heading block h-[1lh] w-80 max-w-full" /></span>
    <div className={ROW}><Blanks count={16} /></div>
  </section>
);

/** Every anime they haven't graded, to read about, to put on the watch list or to mark as seen. */
export function Find({ listed, start, startsMarking = false, isBlank = false }: FindProps) {
  const collection = useCollection(listed, start);
  const { find, ranked, ungraded, statusOf, hidden, watching } = collection;
  const { tile, markAll, changed, setLast, gradeAll, dialog, asOf, bar } = useTiles(collection, "discover");
  const { shows, board, rankedShows } = asOf;
  const [isMarking, setIsMarking] = useState(startsMarking);
  useEffect(() => void (isMarking && readyRun()), [isMarking]);
  // A studio and the hidden shows are at this address too, so coming from there has to change it back.
  useTabTitle(isBlank ? null : "Discover");

  // One that was hidden just now stays in its place, and so do its other seasons.
  const hiddenBefore = hidden.filter(({ id }) => !changed.has(id));
  /** They're watching another season of it, and its page has them all. */
  const isOnAnother = (anime: Anime) => !statusOf(anime.id) && watching.some(({ id }) => id !== anime.id && isSameShow(id, anime.id));
  /** One they don't need to see here: they have it, or they never want to. */
  const isKnown = (anime: Anime) => !changed.has(anime.id) && (!!(ranked(anime.id) ?? find(anime.id)) || hiddenBefore.some((one) => isHiddenWith(anime, one)) || isOnAnother(anime));
  const { rows: suggestions, coming, grow } = useSuggestions(shows, board, (anime) => isKnown(anime) || rankedShows.some((show) => sharesTitle(anime, show)));

  // A new season of something they know is news. An old one isn't.
  const isLeftOut = (anime: Anime, categories: readonly CategoryId[]) =>
    isKnown(anime) || (!NEW_CATEGORIES.some(({ id }) => categories.includes(id)) && !changed.has(anime.id) && rankedShows.some((show) => isPartOf(anime, show) || (show.id !== null && isSameShow(show.id, anime.id))));

  const toGrade = ungraded.length;
  const gradeThem = { text: toGrade === 1 ? "Grade it" : "Grade them", onClick: gradeAll };
  const stop = () => {
    setIsMarking(false);
    setLast(toGrade > 0 ? { text: `${toGrade === 1 ? "1 show doesn’t" : `${toGrade} shows don’t`} have a grade yet.`, next: gradeThem } : null);
  };
  const begin = () => {
    setIsMarking(true);
    setLast(null);
  };

  /** What isn't out yet. Nobody has seen that, so it would be in the way of marking. */
  const comingSoon = (categories: readonly CategoryId[], title: string) => !isMarking && (
    <ComingSoon key={categories.join()} categories={categories} title={title} className={ROW} isKnown={isKnown} tile={(anime, when) => tile(anime, false, when)} />
  );

  const above = (picked: readonly CategoryId[]) => {
    const [tab] = picked;
    if (tab) {
      if (picked.some((one) => NOT_A_KIND.includes(one))) return null;
      const name = sayCategories(picked, ALL);
      // Two categories are about as narrow as a type of show in one.
      const rows = (picked.length === 1 && ROWS[tab]) || [];
      return (
        <>
          {comingSoon(picked, `Coming soon in ${name}`)}
          {rows.map((row) => (
            <TypeRow key={`${tab}/${row.id}`} category={tab} row={row} className={ROW} isLeftOut={(anime) => isLeftOut(anime, picked)} tile={(anime) => tile(anime, isMarking)} />
          ))}
          <h2 className={HEADING}>{rows.length > 0 ? `Everything in ${name}` : `Out now in ${name}`}</h2>
        </>
      );
    }
    return (
      <>
        {Array.from({ length: coming }, (_, i) => <BlankRow key={i} />)}
        {isBlank && coming === 0 && <div className="if-rows"><BlankRow /><BlankRow /><BlankRow /><BlankRow /></div>}
        {suggestions.map(({ id, because: show, anime, hasMore }) => (
          <Sideways key={id} title={show ? because(show, board.grades[show.name]) : "Your best matches"} className={ROW} onNearEnd={() => grow(id)}>
            {anime.map((one) => tile(one, isMarking))}
            {hasMore && <Blanks count={3} />}
          </Sideways>
        ))}
        {comingSoon(["popular"], "Coming soon")}
        <Studios rankedShows={rankedShows} />
        <h2 className={HEADING}>Airing now</h2>
      </>
    );
  };

  return (
    <>
    <Browser
      title="Discover"
      categories={ALL}
      // Someone who came to add what they've seen gets the covers first.
      first={startsMarking ? ["popular"] : []}
      last="airing"
      above={above}
      isLeftOut={isLeftOut}
      tile={(anime) => tile(anime, isMarking)}
      lead={
        <div className="mt-5 flex min-h-[3.5rem] flex-wrap items-center gap-x-5 gap-y-3 text-xl leading-tight font-semibold">
          <button type="button" className={isMarking ? DARK : LIGHT} aria-pressed={isMarking} onClick={isMarking ? stop : begin}>Mark many as seen</button>
        </div>
      }
      alsoFound={(search) => <StudioMatches search={search} />}
      after={(showing) => (
        <>
          {isMarking && showing.some(({ id }) => !ranked(id) && !statusOf(id)) && <button type="button" className={LIGHT} onClick={() => markAll(showing)}>Seen all of these</button>}
          {hidden.length > 0 && <Link href={HIDDEN.href} className={`${LIGHT} inline-flex items-center`}>Hidden shows ({hidden.length})</Link>}
        </>
      )}
    />
    {isMarking && (
      <div className="marking font-pick">
        <p role="status">{toGrade === 0 ? "Tap every show you’ve seen." : `${toGrade} to grade`}</p>
        {toGrade > 0 && <button type="button" className={`${DARK} !bg-page-dark !text-paper`} onClick={gradeAll}>{gradeThem.text}</button>}
        <button type="button" className={`${DARK} !bg-page-dark/12 !text-page-dark`} onClick={stop}>Done</button>
      </div>
    )}
    {dialog}
    <UndoBar {...bar} />
    </>
  );
}
