import { type CSSProperties, useLayoutEffect, useRef } from "react";
import { type Board, SPOTS, toRows } from "../../lib/board";
import { COLORS } from "../../lib/colors";
import { GRADES } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { calm } from "./calm";
import { GradeMark } from "./grade-mark";
import { Poster } from "./poster";

const FOLD_MS = 260;

interface Props {
  board: Board;
  find: (names: string[]) => Show[];
  /** The show being dragged. */
  lifted: string;
  over: string;
}

/**
 * While a cover is dragged, the whole board folds up to fit the window: Mt. Rushmore, and a place for every grade with
 * what's in it. Each grade is always in the same place, and nothing has to scroll.
 */
export function Fold({ board, find, lifted, over }: Props) {
  const root = useRef<HTMLDivElement>(null);

  // The covers on screen fly to their places, so it's clear that this is the same board.
  useLayoutEffect(() => {
    if (calm() || !root.current) return;
    const page = new Map([...document.querySelectorAll<HTMLElement>(".board main [data-show]")].map((show) => [show.dataset.show, show]));
    const moves = [...root.current.querySelectorAll<HTMLElement>("[data-mini]")].flatMap((mini) => {
      const from = page.get(mini.dataset.mini)?.querySelector(".art")?.getBoundingClientRect();
      const to = mini.getBoundingClientRect();
      return from && to.height > 0 && from.bottom > 0 && from.top < innerHeight ? [{ mini, from, to }] : [];
    });
    for (const { mini, from, to } of moves) {
      mini.animate(
        { transform: [`translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.height / to.height})`, "none"] },
        { duration: FOLD_MS, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" },
      );
    }
  }, []);

  const four = find(board.four);
  const inGrade = new Map(toRows(board).map(({ grade, names }) => [grade, find(names)]));
  const mini = (show: Show) => (
    <span key={show.name} className="mini"><span data-mini={show.name} data-lifted={show.name === lifted || undefined}><Poster show={show} isLazy={false} /></span></span>
  );

  return (
    <div ref={root} className="fold" aria-hidden="true">
      <ol>
        {Array.from({ length: SPOTS }, (_, i) => {
          const show = four[i];
          // They fill up from the left.
          const isOpen = i <= four.length;
          return (
            <li key={i} data-drop={isOpen ? `four:${i}` : undefined} data-over={over === `four:${i}` || undefined} data-free={!show || undefined}>
              {show ? <>{mini(show)}<b>{show.label}</b></> : <b>{i === four.length && "Mt. Rushmore"}</b>}
            </li>
          );
        })}
      </ol>
      <ul>
        {GRADES.map((grade) => (
          <li key={grade} data-drop={grade} data-over={over === grade || undefined} style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}>
            <div>
              <span className="letter"><GradeMark grade={grade} /></span>
              <span className="minis">{inGrade.get(grade)?.map(mini)}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
