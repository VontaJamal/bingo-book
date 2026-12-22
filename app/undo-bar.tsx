import { useEffect, useState } from "react";

export interface Undoable {
  text: string;
  /** Left out when it only says what happened. */
  undo?: () => void;
  /** It was done from the keyboard, so the button is next in line. */
  isByKey?: boolean;
}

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

  return (
    <div className="undo" role="status">
      {last && (
        <p key={last.text} onPointerEnter={() => setIsHeld(true)} onPointerLeave={() => setIsHeld(false)} onFocus={() => setIsHeld(true)} onBlur={() => setIsHeld(false)}>
          {last.text}
          {last.undo && <button type="button" autoFocus={last.isByKey} onClick={() => { last.undo?.(); onDone(); }}>Undo</button>}
        </p>
      )}
    </div>
  );
}
