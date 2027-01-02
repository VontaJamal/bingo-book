import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export interface Undoable {
  text: string;
  /** Left out when it only says what happened. */
  undo?: () => void;
  /** What someone may want to do next. */
  link?: { href: string; text: string };
  /** The same, for something that happens on this page. */
  next?: { text: string; onClick: () => void };
  /** It was done from the keyboard, so the button is next in line. */
  isByKey?: boolean;
}

let said = 0;

/** Says what just changed and offers the way back, long enough to notice a slip. */
export function UndoBar({ last, onDone }: { last: Undoable | null; onDone: () => void }) {
  // Nobody should lose the button while they're reaching for it.
  const [isHeld, setIsHeld] = useState(false);
  useEffect(() => {
    if (!last || isHeld) return;
    const timer = setTimeout(onDone, 15_000);
    return () => clearTimeout(timer);
    // `onDone` is new on every render, and shouldn't start the wait again.
  }, [last, isHeld]);
  useEffect(() => setIsHeld(false), [last]);
  // The same words about another show come in again.
  const turn = useMemo(() => ++said, [last]);

  return (
    <div className="undo" role="status">
      {last && (
        <p key={turn} onPointerEnter={() => setIsHeld(true)} onPointerLeave={() => setIsHeld(false)} onFocus={() => setIsHeld(true)} onBlur={() => setIsHeld(false)}>
          <span>{last.text}</span>
          {last.link && <Link href={last.link.href}>{last.link.text}</Link>}
          {last.next && <button type="button" className="next" onClick={last.next.onClick}>{last.next.text}</button>}
          {last.undo && <button type="button" autoFocus={last.isByKey} onClick={() => { last.undo?.(); onDone(); }}>Undo</button>}
        </p>
      )}
    </div>
  );
}
