import { type CSSProperties, useLayoutEffect, useRef } from "react";
import { type Board, SPOTS, toRows } from "../../lib/board";
import { COLORS } from "../../lib/colors";
import { GHOST, type Point } from "../../lib/drag";
import { GRADES } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { calm } from "./calm";
import { GradeMark } from "./grade-mark";
import { Poster } from "./poster";

const OPEN_MS = 440;
const LAND_MS = 200;
const CLOSE_MS = 340;
const OUT_OF_VIEW = "translateY(102%)";

interface Props {
  board: Board;
  find: (names: string[]) => Show[];
  /** The show being dragged. */
  lifted: string;
  over: string;
  /** Where the cover was let go. From then on the board goes away again. */
  letGo: Point | null;
  onClosed: () => void;
}

/**
 * While a cover is dragged, the whole board comes up over the lower part of the window: Mt. Rushmore, and a place for every
 * grade with what's in it. Each grade is always in the same place, and the page behind it stays as it is.
 */
export function Fold({ board, find, lifted, over, letGo, onClosed }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const moves = useRef<Animation[]>([]);
  const isClosing = letGo !== null;

  useLayoutEffect(() => {
    if (!root.current || !sheet.current || !veil.current) return;
    if (calm()) {
      if (isClosing) onClosed();
      return;
    }
    // From where it is, when it turns around on the way.
    const isNew = moves.current.length === 0;
    const at = isNew ? OUT_OF_VIEW : getComputedStyle(sheet.current).transform;
    const shade = isNew ? 0 : Number(getComputedStyle(veil.current).opacity);
    for (const move of moves.current) move.cancel();

    if (!letGo) {
      const timing: KeyframeAnimationOptions = { duration: OPEN_MS, easing: "cubic-bezier(0.4, 0, 0.15, 1)", fill: "both" };
      moves.current = [sheet.current.animate({ transform: [at, "none"] }, timing), veil.current.animate({ opacity: [shade, 1] }, timing)];
      return;
    }

    // A cover that was let go on the board lands in its place first, so it's clear where it went.
    const mini = [...root.current.querySelectorAll<HTMLElement>("[data-mini]")].find((one) => one.dataset.mini === lifted);
    const home = mini?.getBoundingClientRect();
    const isLanding = home !== undefined && home.height > 0 && letGo.y > sheet.current.getBoundingClientRect().top;
    const timing: KeyframeAnimationOptions = { duration: CLOSE_MS, delay: isLanding ? LAND_MS : 0, fill: "both" };
    moves.current = [
      sheet.current.animate({ transform: [at, OUT_OF_VIEW] }, { ...timing, easing: "cubic-bezier(0.45, 0, 0.6, 1)" }),
      veil.current.animate({ opacity: [shade, 0] }, timing),
    ];
    if (mini && isLanding) {
      const [x, y] = [letGo.x - home.x - home.width / 2, letGo.y - home.y - home.height / 2];
      mini.style.zIndex = "1";
      moves.current.push(mini.animate({ transform: [`translate(${x}px, ${y}px) scale(${GHOST.height / home.height})`, "none"] }, { duration: LAND_MS, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }));
    }
    // Picking up the next cover on the way cancels these, and brings the board back.
    Promise.all(moves.current.map((move) => move.finished)).then(onClosed, () => {});
  }, [isClosing]);
  useLayoutEffect(() => () => moves.current.forEach((move) => move.cancel()), []);

  const four = find(board.four);
  const inGrade = new Map(toRows(board).map(({ grade, names }) => [grade, find(names)]));
  const mini = (show: Show) => (
    <span key={show.name} className="mini"><span data-mini={show.name} data-lifted={(show.name === lifted && !isClosing) || undefined}><Poster show={show} isLazy={false} /></span></span>
  );

  return (
    <div ref={root} className="fold" data-closing={isClosing || undefined} aria-hidden="true">
      <div ref={veil} className="veil" />
      <div ref={sheet} className="sheet">
        <ol>
          {Array.from({ length: SPOTS }, (_, i) => {
            const show = four[i];
            // They fill up from the left.
            const isOpen = i <= four.length;
            return (
              <li key={i} data-drop={isOpen ? `four:${i}` : undefined} data-over={over === `four:${i}` || undefined}>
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
    </div>
  );
}
