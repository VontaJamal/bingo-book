import { animate, spring } from "animejs";
import { type CSSProperties, lazy, type ReactNode, Suspense, useLayoutEffect, useRef, useState } from "react";
import type { Anime } from "../../lib/catalog";
import { COLORS } from "../../lib/colors";
import type { Picks } from "../../lib/landing";
import { type Grade, GRADES } from "../../lib/rankings";
import { toShow } from "../../lib/shows";
import { calm } from "../board/calm";
import { GradeMark, print, sayGrade } from "../board/grade-mark";
import { Poster } from "../board/poster";
import { Glass } from "../search/glass";
import { Cross } from "./cross";
import { flyFrom } from "./fly";

const load = () => import("../search/search-dialog");
const SearchDialog = lazy(async () => ({ default: (await load()).SearchDialog }));

type Graded = Picks["graded"][number];

const LETTERS = [...new Set(GRADES.map((grade) => grade.charAt(0)))];

/** How many places the shelf starts with. */
const SHELF = 8;

/** What the page says back, by letter. */
const REACTIONS: Record<string, string> = {
  S: "Say less.", A: "Respect.", B: "That’s fair.", C: "Mid. Got it.", D: "Ouch.", F: "Violence.",
};

/** The height the shelf adds to the page. */
const roomFor = (root: HTMLElement | null) => {
  const shelf = root?.querySelector<HTMLElement>(".shelf");
  return shelf ? shelf.offsetHeight + parseFloat(getComputedStyle(shelf).marginTop) : 0;
};

/** Moves an element to its place from this far below it, with everything after it. */
const slide = (element: HTMLElement | null, by: number) => {
  if (element) animate(element, { marginTop: [by, 0], duration: 320, ease: "out(3)", onComplete: () => { element.style.marginTop = ""; } });
};

const color = (grade: Grade) => ({ "--c": COLORS[grade][0], "--on": COLORS[grade][1] }) as CSSProperties;

interface Props {
  /** What's left to grade, starting with the one on screen. */
  queue: Anime[];
  graded: Graded[];
  onGrade: (anime: Anime, grade: Grade) => void;
  onSkip: (anime: Anime) => void;
  /** They looked up a show of their own to grade. */
  onWant: (anime: Anime) => void;
  onTakeOff: (anime: Anime) => void;
  /** What to do next, under the shelf. */
  children: ReactNode;
}

/** A few shows to grade. Each one flies onto a shelf that stays sorted, best first. There's no shelf until the first one. */
export function GradeSome({ queue, graded, onGrade, onSkip, onWant, onTakeOff, children }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const from = useRef<{ id: number; box: DOMRect } | null>(null);
  const below = useRef<HTMLDivElement>(null);
  /** How much room the shelf took before they took a show off. Null when that isn't what just happened. */
  const room = useRef<number | null>(null);
  const [last, setLast] = useState<Graded | null>(null);
  /** Null until it's needed, because the search brings a lot with it. */
  const [isSearching, setIsSearching] = useState<boolean | null>(null);
  const [now, ...next] = queue;
  const shelf = graded.toSorted((a, b) => GRADES.indexOf(a.grade) - GRADES.indexOf(b.grade));

  const give = (grade: Grade) => {
    const cover = root.current?.querySelector(".now");
    if (!now || !cover) return;
    from.current = { id: now.id, box: cover.getBoundingClientRect() };
    setLast({ anime: now, grade });
    onGrade(now, grade);
  };

  const takeOff = (anime: Anime) => {
    room.current = roomFor(root.current);
    setLast(null);
    onTakeOff(anime);
  };

  useLayoutEffect(() => {
    const flight = from.current;
    const before = room.current;
    from.current = null;
    room.current = null;
    if (calm()) return;
    // The page below makes way for the shelf, and closes up again when it's gone.
    if (flight && graded.length === 1) slide(below.current, -roomFor(root.current));
    if (before && graded.length === 0) slide(below.current, before);
    if (!flight) return;
    const landed = root.current?.querySelector<HTMLElement>(`[data-shelf="${flight.id}"]`);
    if (landed) flyFrom(landed, flight.box);
    const coming = root.current?.querySelector(".now");
    if (coming) animate(coming, { x: [90, 0], opacity: [0, 1], ease: spring({ stiffness: 300, damping: 24 }) });
  }, [graded]);

  const lookUp = (
    <button type="button" className="go" onClick={() => setIsSearching(true)} onPointerEnter={() => void load()} onFocus={() => void load()}>
      <Glass />{now ? "Grade a different show" : "Grade any other show"}
    </button>
  );

  return (
    <div ref={root} className="grade-some">
      <div className="one">
        {now ? (
          <>
            <div className="pile">
              {next.slice(0, 2).map((one) => <span key={one.id} className="behind" aria-hidden="true"><span className="art"><Poster show={toShow(one)} /></span></span>)}
              <div key={now.id} className="now"><span className="art"><Poster show={toShow(now)} big /></span></div>
            </div>
            <div className="ask">
              <h3 aria-live="polite" data-long={now.title.length > 24 || undefined}>
                <small>What grade does</small> <span>{now.title} <small>get?</small></span>
              </h3>
              <p className="ends">
                <span><span className="sr-only">S+: </span>All‑timer</span>
                <span><span className="sr-only">F: </span>Want my time back</span>
              </p>
              <div className="pad" role="group" aria-label={`Grade ${now.title}`}>
                {LETTERS.map((letter) => (
                  <div key={letter}>
                    {GRADES.filter((grade) => grade.startsWith(letter)).map((grade) => (
                      <button key={grade} type="button" style={color(grade)} aria-label={sayGrade(grade)} onClick={() => give(grade)}><GradeMark grade={grade} /></button>
                    ))}
                  </div>
                ))}
              </div>
              <p className="after">
                <button type="button" className="quiet" onClick={() => onSkip(now)}>I haven’t seen it</button>
                {lookUp}
                <span role="status">{last && <><strong>{last.anime.title}, {print(last.grade)}.</strong> {REACTIONS[last.grade.charAt(0)]}</>}</span>
              </p>
            </div>
          </>
        ) : (
          <div className="done">
            <h3>{graded.length > 0 ? "Now that’s a list" : "Okay, you’ve got catching up to do"}</h3>
            {lookUp}
          </div>
        )}
      </div>

      {graded.length > 0 && <ol className="shelf" aria-label="What you’ve graded, best first">
        {shelf.map(({ anime, grade }) => (
          <li key={anime.id} data-shelf={anime.id} style={color(grade)}>
            <button type="button" onClick={() => takeOff(anime)} aria-label={`Take ${anime.title} off`}>
              <span className="art"><Poster show={toShow(anime)} /></span>
              <span className="off" aria-hidden="true"><Cross /></span>
            </button>
            <span className="tag"><GradeMark grade={grade} /><span className="sr-only">{sayGrade(grade)}, {anime.title}</span></span>
          </li>
        ))}
        {queue.slice(0, Math.max(0, SHELF - graded.length)).map(({ id }) => <li key={id} aria-hidden="true"><span className="art"><span className="poster" /></span></li>)}
      </ol>}
      <div ref={below} className="below">{children}</div>
      {isSearching !== null && (
        <Suspense fallback={null}>
          <SearchDialog isOpen={isSearching} onPick={onWant} onClose={() => setIsSearching(false)} />
        </Suspense>
      )}
    </div>
  );
}
