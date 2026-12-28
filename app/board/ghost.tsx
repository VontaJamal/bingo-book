import { type RefObject, useLayoutEffect, useRef } from "react";
import type { Show } from "../../lib/shows";
import { calm } from "./calm";
import { Poster } from "./poster";
import type { Point } from "./use-drag";

export const GHOST = { width: 104, height: 156 };

/** Stiffness and damping per second. It trails the pointer a little and settles without wobbling. */
const PULL = 620;
const DRAG = 40;
const DEGREES_PER_SPEED = 0.012;
const MOST_DEGREES = 16;
const REST_DEGREES = 3;
/** Between the cover and the scale it stays clear of. */
const GAP = 14;

/** The cover being dragged. It hangs from the pointer, and swings with the speed it's moved at. Over the scale it waits next to it, so the grade can be read. */
export function Ghost({ show, from, pointer }: { show: Show; from: Point; pointer: RefObject<Point> }) {
  const element = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const isCalm = calm();
    const at = { ...from };
    // Its width, because it is still sliding in.
    const scale = document.querySelector<HTMLElement>(".scale")?.offsetWidth ?? 0;
    const target = () => ({ x: pointer.current.x < scale ? scale + GAP + GHOST.width / 2 : pointer.current.x, y: pointer.current.y });
    const speed = { x: 0, y: 0 };
    let tilt = REST_DEGREES;
    let frame = 0;
    let before = performance.now();
    const step = (now: number) => {
      const to = target();
      // Small steps, so a slow frame can't throw it off the screen.
      for (let left = Math.min(0.05, (now - before) / 1000); left > 0; left -= 0.004) {
        const time = Math.min(0.004, left);
        for (const axis of ["x", "y"] as const) {
          speed[axis] += ((to[axis] - at[axis]) * PULL - speed[axis] * DRAG) * time;
          at[axis] += speed[axis] * time;
        }
      }
      before = now;
      if (isCalm) Object.assign(at, to);
      const lean = isCalm ? 0 : Math.max(-MOST_DEGREES, Math.min(MOST_DEGREES, speed.x * DEGREES_PER_SPEED));
      tilt += (REST_DEGREES + lean - tilt) * 0.25;
      if (element.current) element.current.style.transform = `translate(${at.x - GHOST.width / 2}px, ${at.y - GHOST.height / 2}px) rotate(${tilt}deg)`;
      frame = requestAnimationFrame(step);
    };
    step(before);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <div ref={element} className="ghost" aria-hidden="true"><Poster show={show} /></div>;
}
