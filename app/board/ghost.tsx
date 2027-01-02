import { type CSSProperties, type RefObject, useLayoutEffect, useRef } from "react";
import { COLORS } from "../../lib/colors";
import { GHOST, type Point } from "../../lib/drag";
import { GRADES } from "../../lib/rankings";
import type { Show } from "../../lib/shows";
import { useSide } from "../side";
import { calm } from "./calm";
import { GradeMark } from "./grade-mark";
import { partsOf } from "./parts-of";
import { Poster } from "./poster";

/** Stiffness and damping per second. It trails the pointer a little and settles without wobbling. */
const PULL = 900;
const DRAG = 52;
const DEGREES_PER_SPEED = 0.012;
const MOST_DEGREES = 16;
const REST_DEGREES = 3;
const SHRINK_MS = 90;

/** The cover being dragged. It hangs from the pointer, swings with the speed it's moved at, and wears the grade it would get. */
export function Ghost({ show, from, over, pointer }: { show: Show; from: Point; over: string; pointer: RefObject<Point> }) {
  const element = useRef<HTMLDivElement>(null);
  const side = useSide();

  useLayoutEffect(() => {
    const isCalm = calm();
    // It lifts off from where it was, as big as it was there.
    const cover = partsOf(side, "main [data-show]").find((one) => one.dataset.show === show.name)?.querySelector(".art")?.getBoundingClientRect();
    const at = cover ? { x: cover.x + cover.width / 2, y: cover.y + cover.height / 2 } : { ...from };
    let size = cover ? cover.height / GHOST.height : 1;
    const speed = { x: 0, y: 0 };
    let tilt = 0;
    let frame = 0;
    let before = performance.now();
    const step = (now: number) => {
      const to = pointer.current;
      // Small steps, so a slow frame can't throw it off the screen.
      for (let left = Math.min(0.05, (now - before) / 1000); left > 0; left -= 0.004) {
        const time = Math.min(0.004, left);
        for (const axis of ["x", "y"] as const) {
          speed[axis] += ((to[axis] - at[axis]) * PULL - speed[axis] * DRAG) * time;
          at[axis] += speed[axis] * time;
        }
      }
      size += (1 - size) * (1 - Math.exp(-(now - before) / SHRINK_MS));
      before = now;
      if (isCalm) {
        Object.assign(at, to);
        size = 1;
      }
      const lean = isCalm ? 0 : Math.max(-MOST_DEGREES, Math.min(MOST_DEGREES, speed.x * DEGREES_PER_SPEED));
      tilt += (REST_DEGREES + lean - tilt) * 0.25;
      if (element.current) element.current.style.transform = `translate(${at.x - GHOST.width / 2}px, ${at.y - GHOST.height / 2}px) rotate(${tilt}deg) scale(${size})`;
      frame = requestAnimationFrame(step);
    };
    step(before);
    return () => cancelAnimationFrame(frame);
  }, []);

  const grade = GRADES.find((one) => one === over);
  return (
    <div ref={element} className="ghost" style={GHOST} aria-hidden="true">
      <Poster show={show} />
      {grade && <b key={grade} style={{ background: COLORS[grade][0], color: COLORS[grade][1] } as CSSProperties}><GradeMark grade={grade} /></b>}
    </div>
  );
}
