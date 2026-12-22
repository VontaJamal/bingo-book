import { animate, createTimeline, stagger } from "animejs";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { Anime } from "../../lib/catalog";
import { toShow } from "../../lib/shows";
import { calm } from "../board/calm";
import { Poster } from "../board/poster";
import { flyFrom } from "./fly";
import { clearSword, drawSword, FIRST, HEIGHT, LAST, loadSword, WIDTH } from "./sword";
import { Tray } from "./tray";

const SPOTS = [0, 1, 2, 3];
/** How many covers roll by in each frame before it stops. */
const ROLL = 4;

interface Props {
  popular: Anime[];
  four: (Anime | null)[];
  onPick: (anime: Anime) => void;
  onDrop: (spot: number) => void;
}

/** A row of covers, and four spots under it. Tapping a cover drops it into the next spot. */
export function PickFour({ popular, four, onPick, onDrop }: Props) {
  const frames = useRef<HTMLOListElement>(null);
  const sword = useRef<HTMLCanvasElement>(null);
  /** Where the last cover was tapped, so that it can fly from there. */
  const from = useRef<{ id: number; box: DOMRect } | null>(null);
  const picked = four.flatMap((anime) => anime ?? []);
  const isFull = picked.length === 4;
  const next = four.indexOf(null);
  const hasStarted = picked.length > 0;

  // When the page opens, covers roll by in the frames and stop on four, like a slot machine.
  useEffect(() => {
    const rolls = frames.current?.querySelectorAll(".roll");
    if (!rolls?.length || calm()) return;
    const rolling = animate(rolls, { y: [`-${(100 * (ROLL - 1)) / ROLL}%`, "0%"], delay: stagger(170), duration: 1300, ease: "outQuint" });
    return () => { rolling.revert(); };
  }, []);

  useLayoutEffect(() => {
    const flight = from.current;
    from.current = null;
    const spot = flight && frames.current?.querySelector<HTMLElement>(`[data-id="${flight.id}"]`);
    if (spot && !calm()) flyFrom(spot, flight.box);
  }, [four]);

  useEffect(() => { if (hasStarted && !calm()) loadSword(); }, [hasStarted]);

  // The fourth one gets the sword: it crosses the frames, and they jump.
  useEffect(() => {
    const canvas = sword.current;
    if (!isFull || !canvas || calm()) return;
    const at = { frame: FIRST };
    const jump = (offset: number) => ({ y: [0, offset, 0], duration: 420, ease: "outQuad" });
    const [odd, even] = [0, 1].map((side) => [...(frames.current?.querySelectorAll("li > button") ?? [])].filter((_, i) => i % 2 === side));
    const strike = createTimeline({ delay: 420, onComplete: () => clearSword(canvas) })
      .add(at, { frame: LAST, duration: 420, ease: "outQuad", onUpdate: () => drawSword(canvas, at.frame) }, 0)
      .add(canvas, { x: ["-16%", "0%"], y: ["10%", "0%"], opacity: [0, 1], duration: 300, ease: "outExpo" }, 0)
      .add(canvas, { x: "95%", y: "-42%", duration: 280, ease: "inQuad" }, 520)
      .add(odd ?? [], jump(-14), 660)
      .add(even ?? [], jump(14), 660);
    return () => {
      strike.revert();
      clearSword(canvas);
    };
  }, [isFull]);

  const pick = (anime: Anime, tile: Element) => {
    from.current = { id: anime.id, box: tile.getBoundingClientRect() };
    onPick(anime);
  };

  return (
    <>
      <Tray popular={popular} picked={picked} isFull={isFull} onPick={pick} />
      <div className="spots">
        <ol ref={frames}>
          {SPOTS.map((spot) => {
            const anime = four[spot];
            return (
              <li key={spot} data-id={anime?.id} data-cover={(anime ?? popular[spot])?.id}>
                {anime ? (
                  <button type="button" onClick={() => onDrop(spot)} aria-label={`Take ${anime.title} off`}>
                    <span className="art"><Poster show={toShow(anime)} big /></span>
                    <span className="plate">{anime.title}</span>
                    <span className="off" aria-hidden="true">Take it off</span>
                  </button>
                ) : (
                  <span className="tease" data-next={spot === next || undefined} aria-hidden="true">
                    <span className="art"><span className="window">
                      <span className="roll">
                        {Array.from({ length: ROLL }, (_, i) => popular[spot + i * 4]).map((one, i) => one && <Poster key={one.id} show={toShow(one)} big={i === 0} isLazy />)}
                      </span>
                    </span></span>
                    <span className="plate">{spot === next ? `Pick ${spot + 1} goes here` : `Pick ${spot + 1}`}</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        <canvas ref={sword} width={WIDTH} height={HEIGHT} aria-hidden="true" />
      </div>
      <p className="sr-only" role="status">{hasStarted && `${picked.length} of 4 picked`}</p>
    </>
  );
}
