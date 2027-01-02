import { type CSSProperties, useLayoutEffect, useRef } from "react";
import { type Board, SPOTS, toRows } from "../../lib/board";
import { COLORS } from "../../lib/colors";
import { GHOST, type Point } from "../../lib/drag";
import { GRADES } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { calm } from "./calm";
import { GradeMark } from "./grade-mark";
import { Poster } from "./poster";

/** Long enough to follow where everything goes, and every place can be dropped on from the start. */
const FOLD_MS = 520;
const UNFOLD_MS = 560;
/** Starts slowly, so nothing jumps, and settles softly. */
const GLIDE = "cubic-bezier(0.45, 0, 0.15, 1)";
/** How far something moves that the page shows further up or down. All the way would be a blur of covers. */
const STEP = 56;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Props {
  board: Board;
  find: (names: string[]) => Show[];
  /** The show being dragged. */
  lifted: string;
  over: string;
  /** Where the cover was let go. From then on the board unfolds. */
  letGo: Point | null;
  onUnfolded: () => void;
}

const boxOf = (element: Element): Box => element.getBoundingClientRect();

/** Whether any of it can be seen on the page. */
const isInView = ({ y, height }: Box): boolean => height > 0 && y < innerHeight && y + height > 0;

/** What makes something at `home` look like it's at `at`. */
const looksAt = (at: Box, home: Box): string => {
  const size = at.height / home.height;
  return `translate(${at.x + (at.width - home.width * size) / 2 - home.x}px, ${at.y - home.y}px) scale(${size})`;
};

/** Covers on the page have slanted sides, and small ones don't. */
const SLANTED = "polygon(16% 0, 100% 0, 84% 100%, 0 100%)";
const STRAIGHT = "polygon(0 0, 100% 0, 100% 100%, 0 100%)";

/**
 * While a cover is dragged, the whole board folds up to fit the window: Mt. Rushmore, and a place for every grade with
 * what's in it. Each grade is always in the same place, and nothing has to scroll. Every cover and letter glides there
 * from the page, and back again after the drop.
 */
export function Fold({ board, find, lifted, over, letGo, onUnfolded }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const moves = useRef<Animation[]>([]);
  /** Where each part was before the drop, which makes room for the cover. */
  const homes = useRef(new Map<string, Box>());
  const isUnfolding = letGo !== null;

  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    if (calm()) {
      if (isUnfolding) onUnfolded();
      return;
    }
    const covers = new Map([...document.querySelectorAll<HTMLElement>(".board main [data-show]")].map((show) => [show.dataset.show, show]));
    const isMoving = moves.current.some((move) => move.playState === "running");
    const parts = [...element.querySelectorAll<HTMLElement>("[data-mini], .letter")].map((part) => {
      const { mini } = part.dataset;
      const grade = part.closest("[data-drop]")?.getAttribute("data-drop") ?? "";
      const page = mini ? covers.get(mini)?.querySelector(".art") : document.querySelector(`.board .row[data-grade="${grade}"] > .tag h2`);
      return { part, mini, key: mini ?? `grade ${grade}`, page: page ? boxOf(page) : null, now: isMoving ? boxOf(part) : null };
    });
    for (const move of moves.current) move.cancel();
    const wasHome = homes.current;
    homes.current = new Map(parts.map(({ part, key }) => [key, boxOf(part)]));

    const timing: KeyframeAnimationOptions = { duration: isUnfolding ? UNFOLD_MS : FOLD_MS, easing: GLIDE, fill: "both" };
    const show = (part: Element) => part.animate({ opacity: isUnfolding ? [1, 0] : [0, 1] }, timing);
    // What can't be seen on the page comes once the rest is nearly there, and goes first.
    const arrive = (part: Element, away: Keyframe, rest: Keyframe) =>
      part.animate(isUnfolding ? [rest, { ...away, offset: 0.45 }, away] : [away, { ...away, offset: 0.45 }, rest], timing);
    moves.current = parts.map(({ part, mini, key, page, now }) => {
      const home = homes.current.get(key);
      // Grades without a row, and shows that aren't on the page
      if (!page || !home || home.height === 0) return arrive(part, { opacity: 0 }, { opacity: 1 });
      const isGliding = isInView(page);
      part.style.zIndex = isGliding ? "1" : "";
      const opacity = mini === lifted && !isUnfolding ? 0.25 : 1;
      const rest = { transform: "none", opacity, ...(mini && { clipPath: STRAIGHT }) };
      const away = isGliding
        ? { transform: looksAt(page, home), opacity, ...(mini && { clipPath: SLANTED }) }
        : { ...rest, transform: `translateY(${page.y < 0 ? -STEP : STEP}px)`, opacity: 0 };
      if (!isUnfolding) {
        if (now) return part.animate([{ ...rest, transform: looksAt(now, home) }, rest], timing);
        return isGliding ? part.animate([away, rest], timing) : arrive(part, away, rest);
      }
      // The one that was let go lands in its place first, so it's clear where it went.
      if (mini === lifted) {
        const height = GHOST.height;
        const drop = { x: letGo.x - GHOST.width / 2, y: letGo.y - height / 2, width: GHOST.width, height };
        return part.animate([{ ...rest, transform: looksAt(drop, home) }, { ...rest, offset: 0.3 }, away], timing);
      }
      if (!isGliding) return arrive(part, away, rest);
      const from = now ?? wasHome.get(key) ?? home;
      return part.animate([{ ...rest, transform: looksAt(from, home) }, away], timing);
    });
    moves.current.push(...[...element.querySelectorAll(".back, b")].map(show));
    if (isUnfolding) Promise.all(moves.current.map((move) => move.finished)).then(onUnfolded, () => {});
    // A cover that's picked up again on the way starts this over.
  }, [isUnfolding]);
  useLayoutEffect(() => () => moves.current.forEach((move) => move.cancel()), []);

  const four = find(board.four);
  const inGrade = new Map(toRows(board).map(({ grade, names }) => [grade, find(names)]));
  const mini = (show: Show) => (
    <span key={show.name} className="mini"><span data-mini={show.name} data-lifted={(show.name === lifted && !isUnfolding) || undefined}><Poster show={show} isLazy={false} /></span></span>
  );

  return (
    <div ref={root} className="fold" data-unfolding={isUnfolding || undefined} aria-hidden="true">
      <div className="back" />
      <ol>
        {Array.from({ length: SPOTS }, (_, i) => {
          const show = four[i];
          // They fill up from the left.
          const isOpen = i <= four.length;
          return (
            <li key={i} data-drop={isOpen ? `four:${i}` : undefined} data-over={over === `four:${i}` || undefined} data-free={!show || undefined}>
              <span className="back" />
              {show ? <>{mini(show)}<b>{show.label}</b></> : <b>{i === four.length && "Mt. Rushmore"}</b>}
            </li>
          );
        })}
      </ol>
      <ul>
        {GRADES.map((grade) => (
          <li key={grade} data-drop={grade} data-over={over === grade || undefined} style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties}>
            <div>
              <span className="back" />
              <span className="letter"><GradeMark grade={grade} /></span>
              <span className="minis">{inGrade.get(grade)?.map(mini)}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
