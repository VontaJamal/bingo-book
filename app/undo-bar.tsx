import { useEffect } from "react";

export interface Undoable {
  text: string;
  /** Left out when it only says what happened. */
  undo?: () => void;
}

/** Says what just changed and offers the way back, long enough to notice a slip. */
export function UndoBar({ last, onDone }: { last: Undoable | null; onDone: () => void }) {
  useEffect(() => {
    if (!last) return;
    const timer = setTimeout(onDone, 15_000);
    return () => clearTimeout(timer);
    // `onDone` is new on every render, and shouldn't start the wait again.
  }, [last]);

  return (
    <div className="undo" role="status">
      {last && (
        <p>
          {last.text}
          {last.undo && <button type="button" onClick={() => { last.undo?.(); onDone(); }}>Undo</button>}
        </p>
      )}
    </div>
  );
}
