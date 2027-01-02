"use client";

import { animate, spring, stagger } from "animejs";
import Link from "next/link";
import { type CSSProperties, type MouseEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type Board, changesSince, type Drop, SPOTS, toRows } from "../../lib/board";
import { COLORS } from "../../lib/colors";
import { GHOST, type Point } from "../../lib/drag";
import { GRADES } from "../../lib/rankings";
import type { Side } from "../../lib/shelf";
import type { Show } from "../../lib/shows";
import { HAS_ACCOUNTS } from "../../lib/site";
import { useAccount } from "../account";
import { useCollection } from "../collection";
import { justGraded, setJustGraded } from "../grade/just-graded";
import { ShowLink } from "../show-link";
import { SideContext, SIDES, OtherSide, useInto, useSide } from "../side";
import { useMangaCollection } from "../manga/collection";
import { usePickFour } from "../profile/use-pick-four";
import { SiteNav } from "../site-nav";
import { type Undoable, UndoBar } from "../undo-bar";
import { useIsHere } from "../use-is-here";
import { calm } from "./calm";
import { TakeOff } from "./cross";
import { Fold } from "./fold";
import { EverFour, useEver } from "./ever";
import { partsOf } from "./parts-of";
import { Ghost } from "./ghost";
import { FranchiseTag } from "../franchise-tag";
import { GradeMark, print, sayGrade } from "./grade-mark";
import { NextWatch } from "./next-watch";
import { Poster } from "./poster";
import { RushmoreDialog } from "./rushmore-dialog";
import { useDrag } from "./use-drag";

/** How many panels fit side by side, so that each line can be its own strip. Null until it's measured. */
function useColumns() {
  const ref = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState<number | null>(null);
  // Before the first paint, because the rows get taller with fewer columns and the page may be about to scroll to one.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const width = element.clientWidth;
      setColumns(width < 720 ? 3 : Math.max(4, Math.min(9, Math.floor((width - 200) / 145))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, columns };
}

const chunk = <T,>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/** A link to #changes opens the list, because a browser only scrolls to it. */
const openWhenAsked = (element: HTMLDetailsElement | null) => {
  if (!element || location.hash !== "#changes" || element.dataset.asked) return;
  element.dataset.asked = "yes";
  element.open = true;
  requestAnimationFrame(() => element.scrollIntoView({ block: "center" }));
};

/** What the empty part of Mt. Rushmore says, by how many are up there. */
const TO_PICK = ["Pick your four", "Pick 3 more", "Pick 2 more", "Pick your last one"];

const showPicker = () => document.querySelector(".picker")?.scrollIntoView({ behavior: calm() ? "instant" : "smooth" });

/** How long the covers can't be clicked after one is taken off. */
const SETTLE_MS = 700;

type Collection = ReturnType<typeof useCollection>;

interface Props {
  /** What it needs to know about someone's shows, or about their manga. */
  collection: Pick<Collection, "shows" | "board" | "start" | "ungraded" | "rankedShows" | "place" | "takeOut" | "undo">;
  /** Shows that may come back after they were taken out. */
  listed?: Show[];
  /** Opens something to pick from, over the page. */
  onPick?: () => void;
  /** Where to pick from instead, when the page has no room for that. */
  pickAt?: string;
  /** It shares the page with the other side's board. */
  isPart?: boolean;
  /** Something to pick from, for as long as there's room on Mt. Rushmore. `onArrive` says what's going up, and from where on the screen. */
  picker?: (onArrive: (name: string, label: string, at: Point, undo: () => void) => void) => ReactNode;
  /** What goes under the grades. */
  next?: (onLast: (last: Undoable | null) => void) => ReactNode;
}

/** What just changed, for the bar that can take it back. Two boards on one page share one bar. */
type Last = Undoable & { off?: { side: Side; fromFour: boolean; count: number } };

/** It starts with the ones from a grading run that just ended. */
const useLast = () => useState<Last | null>(() => {
  const fresh = justGraded();
  const words = SIDES[fresh[0]?.startsWith("manga-") ? "manga" : "anime"];
  return fresh.length > 0 ? { text: `${fresh.length === 1 ? `1 ${words.one} is` : `${fresh.length} ${words.many} are`} in your rankings now, marked in yellow.` } : null;
});

/** The anime rankings, and for someone into both, their manga with them: their four favorites ever if they want those, both of their Mt. Rushmores, then the grades. */
export function BoardPage({ listed, start }: { listed: Show[]; start: Board }) {
  const collection = useCollection(listed, start);
  const shelf = useMangaCollection();
  const said = useLast();
  const ever = useEver(collection.shows, shelf.shows, said[1]);
  const into = useInto();
  const isHere = useIsHere();
  const pickFour = usePickFour(collection);
  // What the bar could undo is from before these picks, and would take them off too.
  const onPick = () => {
    said[1](null);
    pickFour.ask();
  };
  const anime = useBoard("anime", said, { collection, listed, isPart: true, onPick, next: (onLast) => <NextWatch collection={collection} onLast={onLast} /> });
  const manga = useBoard("manga", said, { collection: shelf, isPart: true, pickAt: "/manga" });
  // The page is made before it's known who's looking, so the manga is in it, and manga.css shows it to someone who's into both.
  const hasManga = !isHere || into === "both";
  return (
    <div className="manga two">
      <SiteNav />
      <main>
        {hasManga && (!isHere || ever.shows.length > 0) && <div className="part board ever if-both-part"><EverFour {...ever} /></div>}
        <div className="duo">
          <div className={`part board ${anime.dragging}`} {...anime.area}>{anime.four}</div>
          {hasManga && <SideContext value="manga"><div className={`part paper board if-both-part ${manga.dragging}`} {...manga.area}>{manga.four}</div></SideContext>}
        </div>
        {hasManga && ever.shows.length === 0 && <p className="add-ever if-both-part"><button type="button" className="quiet" onClick={ever.ask}>Add four favorites ever, anime and manga together</button></p>}
        {ever.dialog}
        <div ref={anime.root} className={`part board ${anime.dragging}`} {...anime.area}>{anime.rows}{anime.over}</div>
        {hasManga && <SideContext value="manga"><div ref={manga.root} className={`part paper board if-both-part ${manga.dragging}`} {...manga.area}>{manga.rows}{manga.over}</div></SideContext>}
        <div className="part board" {...anime.area}>{anime.more}</div>
      </main>
      {pickFour.dialog}
      <UndoBar last={said[0]} onDone={() => said[1](null)} />
    </div>
  );
}

/** Mt. Rushmore and every grade, for the side of the site this is on. */
export function Rankings(props: Props) {
  const side = useSide();
  const said = useLast();
  const { root, area, dragging, four, rows, over } = useBoard(side, said, props);
  return (
    <div ref={root} {...area} className={`manga board ${side === "manga" ? "paper" : ""} ${dragging}`}>
      <SiteNav />
      <main>{four}{rows}</main>
      <UndoBar last={said[0]} onDone={() => said[1](null)} />
      {over}
    </div>
  );
}

/** The parts of a board. Each has to be in something with its `area`, which is what makes the covers in it draggable. */
function useBoard(side: Side, [last, setLast]: ReturnType<typeof useLast>, { collection, listed = [], picker, pickAt, onPick, isPart = false, next }: Props) {
  /** The other board on the page has its own. */
  const idOf = (name: string) => (isPart && side === "manga" ? `manga-${name}` : name);
  const hasSpots = !!(picker ?? pickAt);
  const words = SIDES[side];
  const { shows, board, start, ungraded, rankedShows, place, takeOut, undo } = collection;
  const { status, isMember } = useAccount();
  /** Until the server answers, that's anyone this browser doesn't know as a member, so nothing moves when it does. */
  const isVisitor = HAS_ACCOUNTS && status !== "in" && !isMember;
  const isHere = useIsHere();
  /** With the ones they took out, which can come back. */
  const byName = new Map([...listed, ...shows].map((show) => [show.name, show]));
  const [asking, setAsking] = useState<{ show: Show; spot: number } | null>(null);
  /** Shows from a grading run that just ended. They're marked until someone leaves the page. */
  const [fresh] = useState(justGraded);
  /** Touch screens show the crosses on graded covers only while someone is clearing out. */
  const [isClearing, setIsClearing] = useState(false);
  /** What just changed places, and where it was let go. */
  const moved = useRef<{ name: string; at?: Point | undefined } | null>(null);
  /** Where the covers were before one was taken off, so the others can slide into the gap. */
  const places = useRef<Map<string | undefined, DOMRect> | null>(null);
  /** When one was last taken off. The next cover slides under the pointer, so a double click has to stop there. */
  const tookAt = useRef(-SETTLE_MS);
  const arrived = useRef(false);
  const { ref: root, columns } = useColumns();
  const { drag, ended, onClosed, pointer, area } = useDrag(side, (name, to) => {
    const show = byName.get(name);
    // Going up on Mt. Rushmore is a big deal, so a drop there asks first.
    if (show && "four" in to && !board.four.includes(name)) {
      // Once the mouse button is up, or letting go would count as a click outside the question and close it.
      setTimeout(() => setAsking({ show, spot: to.four }));
      return;
    }
    // The page is there behind the board, so the others make room.
    slide(() => drop(name, to, true));
  });

  const { profile } = useAccount();
  const drop = (name: string, to: Drop, isDragged = false) => {
    const label = byName.get(name)?.label;
    const from = board.grades[name];
    // A dragged one lands on the board.
    if (!isDragged) moved.current = { name };
    place(name, to);
    if ("four" in to) {
      const other = board.four[to.four];
      if (board.four.length === 3 && !other && !board.four.includes(name)) setLast({ text: profile ? `${profile.name}’s Mt. Rushmore set!` : "Your Mt. Rushmore is set!", undo: () => undo(board) });
      else if (other !== name && (other || !board.four.includes(name))) setLast({ text: `${label} moved on Mt. Rushmore.`, undo: () => undo(board) });
    } else if (board.four.includes(name)) {
      setLast({ text: `${label} is off Mt. Rushmore and in ${print(to.grade)} now.`, undo: () => undo(board) });
    } else if (from !== to.grade) {
      setLast({ text: from ? `${label} went from ${print(from)} to ${print(to.grade)}.` : `${label} got ${print(to.grade)}.`, undo: () => undo(board) });
    }
  };

  /** One that was picked from the page below flies up. That can be out of sight from further down, so the bar says it too. */
  const arrive = (name: string, label: string, at: Point, putBack: () => void) => {
    moved.current = { name, at };
    const left = SPOTS - board.four.length - 1;
    setLast({ text: `${label} is up. ${left > 0 ? `${left} to go.` : "Your Mt. Rushmore is set!"}`, undo: putBack });
  };

  const covers = () => partsOf(side, "main [data-show]");
  const slide = (change: () => void) => {
    places.current = new Map(covers().map((cover) => [cover.dataset.show, cover.getBoundingClientRect()]));
    change();
  };

  const takeOff = ({ name, label }: Show, isByKey: boolean) => slide(() => {
    tookAt.current = performance.now();
    const fromFour = board.four.includes(name);
    // Several in a row come back together.
    const before = last?.off?.side === side && last.off.fromFour === fromFour ? last : null;
    const count = (before?.off?.count ?? 0) + 1;
    let putBack = () => undo(board);
    if (fromFour) {
      moved.current = { name };
      place(name, { grade: "S" });
    } else {
      putBack = takeOut(name);
    }
    setLast({
      off: { side, fromFour, count },
      text: `${count === 1 ? `${label} is` : `${count} ${words.many} are`} ${fromFour ? "off Mt. Rushmore and in S now" : "out of your rankings"}.`,
      undo: before?.undo ?? (() => slide(putBack)),
      isByKey,
    });
  });
  const onClickCapture = (event: MouseEvent) => {
    area.onClickCapture(event);
    if (performance.now() - tookAt.current < SETTLE_MS && (event.target as Element).closest("[data-show]")) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const find = (names: string[]) => names.flatMap((name) => byName.get(name) ?? []);
  const lifted = (show: Show) => drag?.name === show.name || undefined;
  const dragged = drag && byName.get(drag.name);
  const changes = changesSince(start, board);
  const hasGrades = Object.keys(board.grades).length > 0;
  const rows = toRows(board).filter(({ names }) => names.length > 0);

  // Layout effects run before the page is seen. The others wait for the slash, and what they move would jump.
  useLayoutEffect(() => {
    if (calm()) return;
    // The ones that were just graded land one after another.
    const landed = partsOf(side, "main [data-fresh]");
    if (landed.length > 0) animate(landed, { scale: [1.18, 1], rotate: [-4, 0], delay: stagger(Math.min(70, 900 / landed.length), { start: 450 }), ease: spring({ stiffness: 380, damping: 18 }) });
  }, [side]);

  useLayoutEffect(() => {
    if (!moved.current) return;
    const { name, at } = moved.current;
    moved.current = null;
    const [show] = partsOf(side, `main [data-show="${CSS.escape(name)}"]`);
    if (!show || calm()) return;
    const art = (show.querySelector(".art") ?? show).getBoundingClientRect();
    // From where it was let go to its place in the row.
    animate(show, {
      ...(at && { x: [at.x - (art.left + art.width / 2), 0], y: [at.y - (art.top + art.height / 2), 0] }),
      scale: [at ? GHOST.height / art.height : 1.25, 1],
      rotate: [at ? 3 : 0, 0],
      ease: spring({ stiffness: 260, damping: 22 }),
      onBegin: () => void (show.style.zIndex = "7"),
      onComplete: () => void (show.style.cssText = ""),
    });
  }, [board, side]);

  useLayoutEffect(() => {
    const before = places.current;
    places.current = null;
    if (!before || calm()) return;
    for (const cover of covers()) {
      const from = before.get(cover.dataset.show);
      const to = cover.getBoundingClientRect();
      const [x, y] = from ? [from.x - to.x, from.y - to.y] : [0, 0];
      // The one that changed rows lands by itself, and nobody sees the ones off screen.
      if ((!x && !y) || Math.abs(y) > innerHeight || to.top > innerHeight || to.bottom < 0) continue;
      animate(cover, { x: [x, 0], y: [y, 0], duration: 340, ease: "outExpo", onComplete: () => void (cover.style.cssText = "") });
    }
  }, [board]);

  useEffect(() => () => setJustGraded([]), []);

  // Arriving from a show that was just graded: go to it and point it out. After grading several, the page stays at the top.
  useLayoutEffect(() => {
    const name = decodeURIComponent(location.hash.slice(1));
    if (!name || arrived.current || columns === null) return;
    const [show] = partsOf(side, `main [data-show="${CSS.escape(name)}"], .new[id="${CSS.escape(name)}"]`);
    if (!show) return;
    arrived.current = true;
    // Next.js scrolls to the top in this same step, so this goes right after it.
    queueMicrotask(() => show.scrollIntoView({ block: "center" }));
    if (!calm()) animate(show, { scale: [1.2, 1], rotate: [-3, 0], delay: 400, ease: spring({ stiffness: 300, damping: 16 }) });
  }, [shows, side, columns]);

  const strips = (row: Show[]) => (
    <div className="strips">
      {chunk(row, columns ?? 8).map((line) => (
        <ul key={line[0]?.name}>
          {line.map((show) => (
            <li key={show.name} data-show={show.name} data-lifted={lifted(show)} data-fresh={fresh.includes(show.name) || undefined}>
              <Link href={show.href} draggable={false}>
                <span className="art"><Poster show={show} /></span>
                <span className="name">{show.label}</span>
              </Link>
              <TakeOff label={`Take ${show.label} out of your rankings`} onClick={(isByKey) => takeOff(show, isByKey)} />
            </li>
          ))}
          {Array.from({ length: (columns ?? 8) - line.length }, (_, i) => <li key={i} className="gap" aria-hidden="true" />)}
        </ul>
      ))}
    </div>
  );

  return {
    root,
    area: { ...area, onClickCapture, "data-board": side },
    /** For the class of everything that has the `area`. */
    dragging: drag || ended ? "dragging" : "",
    four: (
      <section className="four" aria-labelledby={idOf("four")} data-full={board.four.length === 4 || undefined}>
        <div className="top-line">
          {isPart && side === "manga"
            ? <h2 id={idOf("four")}>Mt. Rushmore: manga</h2>
            : <h1 id="four">{picker && isHere && board.four.length < 4 ? "What’s your four?" : "Mt. Rushmore"}{isPart && <span className="if-both">: anime</span>}</h1>}
          {!isPart && <OtherSide />}
            {pickAt && isHere && board.four.length < SPOTS && <Link href={pickAt} className="go pick-at">{board.four.length === 0 ? `Pick your four ${words.many}` : `Pick ${SPOTS - board.four.length} more`}</Link>}
        </div>
        <ol data-none={(!hasSpots && isHere && board.four.length === 0) || undefined} data-waiting={!isHere || undefined}>
          {find(board.four).map((show, i) => (
            <li key={show.name} data-show={show.name} data-cover={show.cover?.id} data-drop={`four:${i}`} data-lifted={lifted(show)} data-over={drag?.over === `four:${i}` || undefined}>
              <Link href={show.href} draggable={false}>
                <span className="art"><Poster show={show} big /></span>
                <div className="plate">
                  <h2>{show.label}</h2>
                  {show.isFranchise && <FranchiseTag isPart />}
                </div>
              </Link>
              <TakeOff label={`Take ${show.label} off Mt. Rushmore`} says="Take it off" onClick={(isByKey) => takeOff(show, isByKey)} />
            </li>
          ))}
          {!isHere && !hasSpots && Array.from({ length: 4 }, (_, i) => <li key={i} className="if-four" aria-hidden="true"><span className="art"><span className="poster blank" /></span></li>)}
          {hasSpots && Array.from({ length: 4 - board.four.length }, (_, i) => {
            const spot = board.four.length + i;
            // Before it's known who's looking, these are the places for the covers they have.
            const inside = <span>{isHere && i === 0 ? "+" : spot + 1}</span>;
            const label = `Pick number ${spot + 1}`;
            return <li key={`spot ${spot}`} className="spot" data-next={(isHere && i === 0) || undefined} data-drop={i === 0 ? `four:${spot}` : undefined} data-over={drag?.over === `four:${spot}` || undefined}>
              {!isHere ? <span className="art">{inside}</span>
                : pickAt ? <Link href={pickAt} className="art" aria-label={label} draggable={false}>{inside}</Link>
                : <button type="button" className="art" aria-label={label} onClick={showPicker}>{inside}</button>}
            </li>;
          })}
          {!hasSpots && board.four.length < 4 && (
            <li className={`room ${isHere ? "" : "unless-four"}`} data-drop={`four:${board.four.length}`} data-over={drag?.over === `four:${board.four.length}` || undefined}>
              {shows.length === 0 ? (
                <p className={isHere ? undefined : "unless-lists"}>
                  <Link href="/discover?mark=seen" className="go">Add shows you’ve seen</Link> <span>Then grade them, and put your best four up here.</span>
                </p>
              ) : (
                <button type="button" onClick={onPick}>
                  <span className="plus" aria-hidden="true">+</span>
                  <strong>{TO_PICK[board.four.length]}</strong>
                  {rankedShows.length > board.four.length && <span className="by-mouse">Or drag a show up here.</span>}
                </button>
              )}
            </li>
          )}
        </ol>
        {isHere && board.four.length < 4 && picker?.(arrive)}
        {isVisitor && !(hasSpots && !isHere) && !(isPart && side === "manga") && (
          <div className="signed-out visitor" data-in-room={(!hasSpots && isHere && board.four.length === 0) || undefined}>
            <h2>You’re not signed in</h2>
            {(!isHere || shows.length > 0) && <p className={isHere ? undefined : "if-lists"}>These rankings are only in this browser. Sign in to keep them, and they’ll join any you already have.</p>}
            {shows.length === 0 && <p className={isHere ? undefined : "unless-lists"}>Sign in to see your own rankings. Anything you grade before that joins them.</p>}
            <Link href="/sign-in" className="go">Sign in</Link>
            {!hasSpots && (!isHere || board.four.length > 0) && <Link href="/" className="quiet">Change your four</Link>}
          </div>
        )}
      </section>
    ),
    rows: (
      <>
        <div className="rows" data-clearing={isClearing || undefined}>
          {isPart && (hasGrades || ungraded.length > 0) && <h2 className="whose if-both-part">Your {side} grades</h2>}
          {hasGrades && (
            <>
              <p className="hint">Drag a cover to change its grade.</p>
              <button type="button" className="quiet clear" aria-pressed={isClearing} onClick={() => setIsClearing(!isClearing)}>{isClearing ? "Done" : `Take ${words.many} out`}</button>
            </>
          )}
          {ungraded.length > 0 && (
            <section className="row new" id={idOf("new")} aria-labelledby={idOf("not-graded")}>
              <div className="tag"><h2 id={idOf("not-graded")}>Not graded yet</h2></div>
              <div>
                <Link href={words.grade} className="go">Grade these</Link>
                {strips(ungraded)}
              </div>
            </section>
          )}
          {rows.map(({ grade, names }) => (
            <section
              key={grade}
              className="row"
              data-grade={grade}
              data-drop={grade}
              data-over={drag?.over === grade || undefined}
              style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}
            >
              <div className="tag"><h2 aria-label={sayGrade(grade)}><GradeMark grade={grade} /></h2></div>
              {strips(find(names))}
            </section>
          ))}
        </div>

        {changes.length > 0 && (
          <details className="changes" id={idOf("changes")} ref={openWhenAsked}>
            <summary>Grades you’ve changed</summary>
            <ul>
              {changes.map(({ name, from, to }) => (
                <li key={name}>
                  <ShowLink show={byName.get(name) ?? { href: words.rankings, label: name, cover: null }} />
                  <span>{from ? `was ${print(from)}` : "was on Mt. Rushmore"}, {to === "out" ? "taken out" : `now ${to ? print(to) : "on Mt. Rushmore"}`}</span>
                  {(from || to === "out") && <button type="button" className="quiet" onClick={() => drop(name, { grade: from ?? "S" })}>Put it back</button>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </>
    ),
    /** After every grade on the page. */
    more: rankedShows.length > 0 && rows.length < GRADES.length && next && <div className="rows more">{next(setLast)}</div>,
    over: (
      <>
        {/* First, so that it finds its cover before the others start to move. */}
        {drag && dragged && <Ghost show={dragged} from={drag.from} over={drag.over} pointer={pointer} />}
        {(drag || ended) && <Fold board={board} find={find} lifted={(drag ?? ended)?.name ?? ""} over={drag?.over ?? ""} letGo={drag ? null : (ended?.at ?? null)} onClosed={onClosed} />}
        {asking && (
          <RushmoreDialog
            show={asking.show}
            four={find(board.four)}
            spot={asking.spot}
            onSwap={(spot, as) => drop(asking.show.name, { four: spot, as })}
            onClose={() => setAsking(null)}
          />
        )}
      </>
    ),
  };
}
