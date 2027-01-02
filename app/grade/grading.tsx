"use client";

import { animate, spring } from "animejs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Board } from "../../lib/board";
import type { Grade } from "../../lib/rankings";
import { back, hold, leaveOut, NEW_RUN, pass, toCome } from "../../lib/run";
import type { Show } from "../../lib/shows";
import { calm } from "../board/calm";
import { print } from "../board/grade-mark";
import { Poster } from "../board/poster";
import { useCollection } from "../collection";
import { SIDES, useSide } from "../side";
import { type Undoable, UndoBar } from "../undo-bar";
import { setJustGraded } from "./just-graded";
import { Scale } from "./scale";
import { Stamp } from "./stamp";

/** How long the stamp takes to land. Taps in that time are ignored, so a double tap can't grade the next show. */
const STAMP_MS = 240;

/** False while the page is being built, before it knows what's saved. */
const useIsReady = () => useSyncExternalStore(() => () => {}, () => true, () => false);

/** Everything without a grade, one show at a time. A tap grades it and brings up the next one. */
export const Grading = ({ listed, start }: { listed: Show[]; start: Board }) => <GradingRun collection={useCollection(listed, start)} />;

interface RunProps {
  collection: Pick<ReturnType<typeof useCollection>, "shows" | "board" | "ungraded" | "firstGrade" | "forget">;
  /** Hears which shows got a grade so far. */
  onGraded?: (names: string[]) => void;
  /** Given when it's over another page: what to do at the end, in place of opening the rankings. */
  onLeave?: () => void;
}

/** The same for anime and for manga. */
export function GradingRun({ collection, onGraded, onLeave }: RunProps) {
  const { shows, board, ungraded, firstGrade, forget } = collection;
  const side = useSide();
  const words = SIDES[side];
  const look = side === "manga" ? "manga paper" : "manga";
  const [run, setRun] = useState(NEW_RUN);
  const [isStamped, setIsStamped] = useState(false);
  const [last, setLast] = useState<Undoable | null>(null);
  const isReady = useIsReady();
  const router = useRouter();
  const stage = useRef<HTMLDivElement>(null);
  const stamp = useRef<HTMLParagraphElement>(null);

  const byName = new Map(shows.map((show) => [show.name, show]));
  const [show, ...next] = toCome(run, ungraded.map(({ name }) => name)).flatMap((name) => byName.get(name) ?? []);
  const before = byName.get(run.past.at(-1) ?? "");
  const grade = show && board.grades[show.name];
  const isDone = !show && (run.past.length > 0 || !!onLeave);
  const graded = run.past.filter((name) => board.grades[name]);

  // The grade is saved right away. Only the next show waits for the stamp to land.
  const give = (to: Grade) => {
    if (!show || isStamped) return;
    firstGrade(show.name, to);
    setRun(hold(run, show.name));
    setLast(null);
    setIsStamped(true);
  };
  const skip = () => show && !isStamped && setRun(pass(run, show.name));
  const goBack = () => !isStamped && setRun(back(run, show?.name));
  const notSeen = () => {
    if (!show?.cover || isStamped) return;
    const putBack = forget(show.cover.id);
    setRun(leaveOut(run, show.name));
    setLast({
      text: `${show.label} is off your list.`,
      undo: () => {
        putBack();
        setRun((now) => hold(now, show.name));
      },
    });
  };

  useLayoutEffect(() => {
    if (!isStamped || !show) return;
    if (stamp.current && !calm()) {
      animate(stamp.current, { scale: [2.1, 1], rotate: [-11, 0], opacity: { to: [0, 1], duration: 60, ease: "linear" }, duration: 140, ease: "out(4)" });
      // The cover takes the hit as the stamp lands.
      const cover = stage.current?.querySelector(".now .art");
      if (cover) animate(cover, { scale: [0.955, 1], delay: 60, ease: spring({ stiffness: 520, damping: 14 }) });
    }
    const timer = setTimeout(() => {
      setRun((now) => pass(now, show.name));
      setIsStamped(false);
    }, STAMP_MS);
    return () => clearTimeout(timer);
  }, [isStamped, show?.name]);

  const stepsBefore = useRef(0);
  useLayoutEffect(() => {
    const isForward = run.past.length > stepsBefore.current;
    stepsBefore.current = run.past.length;
    const cover = stage.current?.querySelector(".now");
    if (cover && !calm()) {
      // The one that was just graded moves over to the left, stamp and all.
      const graded = stage.current?.querySelector(".before button");
      if (graded && isForward) animate(graded, { x: [110, 0], scale: [1.18, 1], ease: spring({ stiffness: 260, damping: 22 }) });
      animate(cover, { x: [90, 0], rotate: [3, 0], opacity: { to: [0, 1], duration: 120, ease: "linear" }, ease: spring({ stiffness: 340, damping: 24 }) });
    }
  }, [show?.name]);

  // The one on screen has its grade before it's in the past.
  const named = [...new Set(isStamped && show ? [...graded, show.name] : graded)];
  useEffect(() => onGraded?.(named), [named.join("\n")]);

  // After the last one, the rankings are next, with everything in place.
  useEffect(() => {
    if (!isDone) return;
    if (onLeave) return onLeave();
    setJustGraded(graded);
    router.replace(words.rankings);
  }, [isDone]);

  if (!isReady || isDone) return <div className={look} />;
  if (!show) {
    return (
      <div className={`${look} run-empty`}>
        <h1>Everything you picked has a grade</h1>
        <p><Link href={words.add} className="go">{words.addSays}</Link> <Link href={words.rankings} className="quiet">See your rankings</Link></p>
      </div>
    );
  }

  const total = run.past.length + 1 + next.length;
  return (
    <div className={`${look} run`}>
      <header>
        <p>{run.past.length + 1} of {total}</p>
        {onLeave
          ? <button type="button" className="quiet" onClick={onLeave}>Finish later</button>
          : <Link href={words.rankings} className="quiet" onClick={() => setJustGraded(graded)}>Finish later</Link>}
        <progress max={total} value={run.past.length} aria-label="Done" />
      </header>
      <main>
        <div className="stage" ref={stage}>
          <div className="side before">
            {before && (
              <button key={before.name} type="button" onClick={goBack} aria-label={`Back to ${before.label}`}>
                <span className="art"><Poster show={before} /></span>
                <Stamp grade={board.grades[before.name]} />
              </button>
            )}
          </div>
          <div className="now" key={show.name}>
            <span className="art"><Poster show={show} big /></span>
            {isStamped && <Stamp grade={grade} ref={stamp} />}
          </div>
          <div className="side after" aria-hidden="true">
            {next.slice(0, 3).map((one) => <span key={one.name} className="art"><Poster show={one} /></span>)}
          </div>
        </div>
        <h1 aria-live="polite" data-long={show.label.length > 34 || undefined}>{show.label}</h1>
        <Scale key={show.name} current={grade} onGrade={give} onBack={goBack} onSkip={skip} />
        <div className="moves">
          <button type="button" className="quiet" disabled={!before} onClick={goBack}>Back</button>
          <button type="button" className="quiet" onClick={skip}>{grade && !isStamped ? `Keep ${print(grade)}` : "Skip"}</button>
          <button type="button" className="quiet" onClick={notSeen}>{words.notDone}</button>
        </div>
      </main>
      <UndoBar last={last} onDone={() => setLast(null)} />
    </div>
  );
}
