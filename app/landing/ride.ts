import { animate } from "animejs";
import { calm } from "../board/calm";

/** Scrolls down to a part slowly enough to see the sword cut the page. Any scroll or key takes over. */
export function rideTo(id: string): boolean {
  const part = document.getElementById(id);
  if (!part || calm()) return false;
  const at = { y: scrollY };
  const ride = animate(at, {
    y: scrollY + part.getBoundingClientRect().top,
    duration: 2600,
    ease: "inOutSine",
    onUpdate: () => scrollTo({ top: at.y, behavior: "instant" }),
    onComplete: () => {
      part.focus({ preventScroll: true });
      stop.abort();
    },
  });
  const stop = new AbortController();
  for (const event of ["wheel", "touchstart", "keydown", "pointerdown"]) {
    addEventListener(event, () => { ride.cancel(); stop.abort(); }, { signal: stop.signal, passive: true });
  }
  return true;
}
