import { type CSSProperties, type RefObject, useLayoutEffect, useRef } from "react";
import { type Board, SPOTS, toRows } from "../../lib/board";
import { COLORS } from "../../lib/colors";
import { GHOST, type Point } from "../../lib/drag";
import { GRADES } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { useSide } from "../side";
import { calm } from "./calm";
import { GradeMark } from "./grade-mark";
import { coversOf, lettersOf } from "./on-page";
import { opening } from "./opening";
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
  /** Where the cover was picked up, and where the pointer is. */
  from: Point;
  pointer: RefObject<Point>;
  onUnfolded: () => void;
}

const boxOf = (element: Element): Box => element.getBoundingClientRect();

/** Whether any of it can be seen on the page. */
const isInView = ({ y, height }: Box): boolean => height > 0 && y < innerHeight && y + height > 0;

const SLIDE_MS = 440;
const LAND_MS = 200;
const SLIDE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
/** How far to drag until the board is all there, when it follows the hand. */
const PULL_FROM = 12;
const PULL_TO = 210;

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
export function Fold({ board, find, lifted, over, letGo, from: start, pointer, onUnfolded }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const moves = useRef<Animation[]>([]);
  /** Where each part was before the drop, which makes room for the cover. */
  const homes = useRef(new Map<string, Box>());
  const isUnfolding = letGo !== null;
  const side = useSide();

  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    if (calm()) {
      if (isUnfolding) onUnfolded();
      return;
    }
    if (opening() === "slide") {
      const sheet = element.querySelector(".sheet");
      const veil = element.querySelector(".veil");
      if (!sheet || !veil) return;
      // From where it is, when it turns around on the way.
      const now = { transform: getComputedStyle(sheet).transform, opacity: Number(getComputedStyle(veil).opacity) };
      const isFirst = moves.current.length === 0;
      for (const move of moves.current) move.cancel();
      const timing: KeyframeAnimationOptions = { duration: SLIDE_MS, easing: "cubic-bezier(0.4, 0, 0.15, 1)", fill: "both" };
      const away = "translateY(102%)";
      if (!letGo) {
        moves.current = [
          sheet.animate({ transform: [isFirst ? away : now.transform, "none"] }, timing),
          veil.animate({ opacity: [isFirst ? 0 : now.opacity, 1] }, timing),
        ];
        return;
      }
      const landed = [...element.querySelectorAll<HTMLElement>("[data-mini]")].find((one) => one.dataset.mini === lifted);
      const home = landed && boxOf(landed);
      // It lands first when it was dropped on the board. Otherwise the board just goes.
      const isLanding = home && letGo.y > boxOf(sheet).y && home.height > 0;
      const delay = isLanding ? LAND_MS : 0;
      moves.current = [
        sheet.animate({ transform: [now.transform, away] }, { ...timing, delay, easing: "cubic-bezier(0.45, 0, 0.6, 1)", duration: 340 }),
        veil.animate({ opacity: [now.opacity, 0] }, { ...timing, delay, easing: "linear", duration: 340 }),
      ];
      if (isLanding) {
        const drop = { x: letGo.x - GHOST.width / 2, y: letGo.y - GHOST.height / 2, ...GHOST };
        landed.style.zIndex = "1";
        moves.current.push(landed.animate({ transform: [looksAt(drop, home), "none"] }, { duration: LAND_MS, easing: SLIDE }));
      }
      Promise.all(moves.current.map((move) => move.finished)).then(onUnfolded, () => {});
      return;
    }
    const isByHand = opening() === "hand" && !isUnfolding;
    const covers = coversOf(side);
    const letters = lettersOf(side);
    const isMoving = moves.current.some((move) => move.playState === "running" || move.playState === "paused");
    const parts = [...element.querySelectorAll<HTMLElement>("[data-mini], .letter")].map((part) => {
      const { mini } = part.dataset;
      const grade = part.closest("[data-drop]")?.getAttribute("data-drop") ?? "";
      const page = mini ? covers.get(mini) : letters.get(grade);
      return { part, mini, key: mini ?? `grade ${grade}`, page: page ? boxOf(page) : null, now: isMoving ? boxOf(part) : null };
    });
    for (const move of moves.current) move.cancel();
    const wasHome = homes.current;
    homes.current = new Map(parts.map(({ part, key }) => [key, boxOf(part)]));

    const timing: KeyframeAnimationOptions = { duration: isUnfolding ? UNFOLD_MS : FOLD_MS, easing: isByHand ? "linear" : GLIDE, fill: "both" };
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
    if (!isByHand) return;
    // As far as the cover has been pulled, until it's all there. From then on it stays.
    let done = 0;
    let frame = 0;
    let before = performance.now();
    const step = (now: number) => {
      const far = Math.hypot(pointer.current.x - start.x, pointer.current.y - start.y);
      const to = Math.max(0, Math.min(1, (far - PULL_FROM) / (PULL_TO - PULL_FROM)));
      done += (to - done) * (1 - Math.exp(-(now - before) / 55));
      before = now;
      if (to === 1 && done > 0.985) done = 1;
      for (const move of moves.current) move.currentTime = done * FOLD_MS;
      if (done < 1) frame = requestAnimationFrame(step);
    };
    for (const move of moves.current) move.pause();
    step(before);
    return () => cancelAnimationFrame(frame);
    // A cover that's picked up again on the way starts this over.
  }, [isUnfolding, side]);

  useLayoutEffect(() => () => moves.current.forEach((move) => move.cancel()), []);

  const four = find(board.four);
  const inGrade = new Map(toRows(board).map(({ grade, names }) => [grade, find(names)]));
  const mini = (show: Show) => (
    <span key={show.name} className="mini"><span data-mini={show.name} data-lifted={(show.name === lifted && !isUnfolding) || undefined}><Poster show={show} isLazy={false} /></span></span>
  );

  return (
    <div ref={root} className="fold" data-opening={opening()} data-unfolding={isUnfolding || undefined} aria-hidden="true">
      <div className="veil" />
      <div className="sheet">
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
    </div>
  );
}
