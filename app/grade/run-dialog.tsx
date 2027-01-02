import "../board/board.css";
import "./grade.css";
import { type ComponentProps, useEffect, useRef } from "react";
import { GradingRun } from "./grading";

/** Everything without a grade, one show at a time, over the page someone is on. */
export function RunDialog({ collection, onClose }: { collection: ComponentProps<typeof GradingRun>["collection"]; onClose: (graded: string[]) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const graded = useRef<string[]>([]);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className="run-dialog" aria-label="Grade what you picked" onClose={() => onClose(graded.current)}>
      <GradingRun collection={collection} onGraded={(names) => { graded.current = names; }} onLeave={() => dialog.current?.close()} />
    </dialog>
  );
}
