import "./grade.css";
import "./grade-one.css";
import { animate } from "animejs";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Grade } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { calm } from "../board/calm";
import { Poster } from "../board/poster";
import { Scale } from "./scale";
import { Stamp } from "./stamp";

/** The second half of a double click on "Grade it" comes this soon, and would land on a grade or close this. */
const DOUBLE_MS = 400;
/** Long enough to see the grade land. */
const STAMPED_MS = 620;

const nothing = () => {};

/** One show to grade, over the page it's on. A tap saves it and closes this. */
export function GradeOne({ show, onGrade, onClose }: { show: Show; onGrade: (grade: Grade) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stamp = useRef<HTMLParagraphElement>(null);
  const [isSettled, setIsSettled] = useState(false);
  const [given, setGiven] = useState<Grade>();

  useEffect(() => {
    dialog.current?.showModal();
    const timer = setTimeout(() => setIsSettled(true), DOUBLE_MS);
    return () => clearTimeout(timer);
  }, []);
  useLayoutEffect(() => {
    if (!given) return;
    if (stamp.current && !calm()) animate(stamp.current, { scale: [2.1, 1], rotate: [-11, 0], opacity: { to: [0, 1], duration: 60, ease: "linear" }, duration: 140, ease: "out(4)" });
    const timer = setTimeout(() => dialog.current?.close(), STAMPED_MS);
    return () => clearTimeout(timer);
  }, [given]);

  const give = (grade: Grade) => {
    if (!isSettled || given) return;
    setGiven(grade);
    onGrade(grade);
  };

  return (
    <dialog ref={dialog} closedby={isSettled ? "any" : "closerequest"} className="grade-one" aria-labelledby="grade-one" onClose={onClose}>
      <div className="what">
        <div className="now"><span className="art"><Poster show={show} /></span><Stamp grade={given} ref={stamp} /></div>
        <h2 id="grade-one" data-long={show.label.length > 34 || undefined}>{show.label}</h2>
      </div>
      <Scale current={given} onGrade={give} onBack={nothing} onSkip={nothing} />
      <button type="button" className="not-now" onClick={() => dialog.current?.close()}>Not now</button>
    </dialog>
  );
}
