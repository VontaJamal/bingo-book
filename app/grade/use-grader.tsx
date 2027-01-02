import dynamic from "next/dynamic";
import { type ReactNode, useRef, useState } from "react";
import type { Grade } from "../../lib/rankings";
import { print } from "../board/grade-mark";
import type { useCollection } from "../collection";
import { SIDES, useSide } from "../side";
import type { Undoable } from "../undo-bar";
import { GradeOne } from "./grade-one";

const loadRun = () => import("./run-dialog");
const RunDialog = dynamic(() => loadRun().then((run) => run.RunDialog), { ssr: false });
/** Gets the run ready, for a page where someone is about to need it. */
export const readyRun = () => void loadRun();

type Collection = Pick<ReturnType<typeof useCollection>, "shows" | "board" | "rankedShows" | "ungraded" | "firstGrade" | "forget" | "undo">;

/** "an A−", "a B". */
const aGrade = (grade: Grade) => `${/^[ASF]/.test(grade) ? "an" : "a"} ${print(grade)}`;

/** Grading on top of the page someone is on, so they're still where they were when it's done. */
export function useGrader(collection: Collection, setLast: (last: Undoable | null) => void) {
  const { shows, board, rankedShows, firstGrade, undo } = collection;
  const { rankings, one, many } = SIDES[useSide()];
  const [open, setOpen] = useState<{ name: string } | "all" | null>(null);
  /** What they had before they graded anything here. */
  const [before, setBefore] = useState<Pick<Collection, "shows" | "board" | "rankedShows"> | null>(null);
  const said = useRef<Undoable | null>(null);

  const start = (next: { name: string } | "all") => {
    setBefore((first) => first ?? { shows, board, rankedShows });
    setLast(null);
    said.current = null;
    setOpen(next);
  };
  const show = open && open !== "all" ? shows.find(({ name }) => name === open.name) : undefined;

  let dialog: ReactNode = null;
  if (open === "all") {
    dialog = (
      <RunDialog
        collection={collection}
        onClose={(graded) => {
          setOpen(null);
          if (graded.length > 0) setLast({ text: graded.length === 1 ? `1 ${one} has a grade now.` : `${graded.length} ${many} have a grade now.`, link: { href: rankings, text: "See your rankings" } });
        }}
      />
    );
  } else if (show) {
    dialog = (
      <GradeOne
        show={show}
        onGrade={(grade) => {
          firstGrade(show.name, grade);
          said.current = { text: `You gave ${show.label} ${aGrade(grade)}.`, undo: () => undo(board), link: { href: `${rankings}#${encodeURIComponent(show.name)}`, text: "See it in your rankings" } };
        }}
        onClose={() => {
          setOpen(null);
          if (!said.current) return;
          setLast(said.current);
          // The button that opened this is gone once the show has a grade, so the keyboard carries on from its cover.
          requestAnimationFrame(() => {
            if (document.activeElement === document.body) document.querySelector<HTMLElement>(`[data-tile] a[href="${CSS.escape(show.href)}"]`)?.focus({ preventScroll: true });
          });
        }}
      />
    );
  }

  return {
    gradeOne: (name: string) => start({ name }),
    gradeAll: () => start("all"),
    dialog,
    /** What to choose and sort the page by. A grade given here doesn't count until the next visit, or everything would move. */
    asOf: before ?? { shows, board, rankedShows },
  };
}
