import { useEffect } from "react";
import { calm } from "../board/calm";

/** Degrees a second a cover is pushed with when the pointer lands on it, and the ones beside it with less. */
const PUSH = 58;
const NUDGE = 22;
/** The spring that brings it back. It swings past the middle about twice. */
const STIFFNESS = 260;
const DAMPING = 13;
/** How fast the picture catches up with the pointer. */
const FOLLOW = 11;

interface Motion {
  x: number;
  y: number;
  lean: number;
  speed: number;
}

/**
 * Covers swing when the pointer lands on them, the way it was going, and their picture drifts with it. The rest is in
 * globals.css, under "A cover to tap". Only what's drawn moves. What the pointer is on stays where it is, so a cover
 * never slides out from under it. One listener does this for every `[data-lively]` in the document.
 */
export function useLivelyCovers() {
  useEffect(() => {
    const moving = new Map<HTMLElement, Motion>();
    let on: HTMLElement | null = null;
    let pointer = { x: 0, y: 0 };
    let frame = 0;
    let last = 0;

    const motionOf = (tile: HTMLElement): Motion => {
      const motion = moving.get(tile) ?? { x: 0, y: 0, lean: 0, speed: 0 };
      moving.set(tile, motion);
      return motion;
    };

    const draw = (now: number) => {
      // After a pause, as if one frame went by. A spring that skips ahead flies off.
      const time = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const box = on?.querySelector(".cover-box")?.getBoundingClientRect();
      const within = (at: number, start: number, size: number) => Math.max(-1, Math.min(((at - start) / size) * 2 - 1, 1));
      for (const [tile, motion] of moving) {
        const isOn = tile === on && box;
        const x = isOn ? within(pointer.x, box.left, box.width) : 0;
        const y = isOn ? within(pointer.y, box.top, box.height) : 0;
        const step = 1 - Math.exp(-FOLLOW * time);
        motion.x += (x - motion.x) * step;
        motion.y += (y - motion.y) * step;
        motion.speed += (-STIFFNESS * motion.lean - DAMPING * motion.speed) * time;
        motion.lean += motion.speed * time;
        const isStill = Math.abs(x - motion.x) + Math.abs(y - motion.y) < 0.005 && Math.abs(motion.lean) < 0.02 && Math.abs(motion.speed) < 0.5;
        if (isStill) moving.delete(tile);
        if (isStill && !isOn) {
          for (const name of ["--x", "--y", "--lean"]) tile.style.removeProperty(name);
          continue;
        }
        tile.style.setProperty("--x", motion.x.toFixed(3));
        tile.style.setProperty("--y", motion.y.toFixed(3));
        tile.style.setProperty("--lean", `${isStill ? 0 : motion.lean.toFixed(3)}deg`);
        // Kept, so the picture goes on from here with the next move.
        if (isStill) resting = { tile, x: motion.x, y: motion.y };
      }
      frame = moving.size ? requestAnimationFrame(draw) : 0;
    };
    let resting: { tile: HTMLElement; x: number; y: number } | null = null;

    const wake = () => {
      if (resting && !moving.has(resting.tile)) moving.set(resting.tile, { x: resting.x, y: resting.y, lean: 0, speed: 0 });
      resting = null;
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };

    const land = (tile: HTMLElement, fromX: number) => {
      const { left, width, top } = tile.getBoundingClientRect();
      // Its top right corner is the hinge, so a cover that's pushed to the right turns to the left.
      const way = fromX < left + width / 2 ? -1 : 1;
      tile.style.setProperty("--side", way < 0 ? "0%" : "100%");
      motionOf(tile).speed += way * PUSH;
      for (const [beside, push] of [[tile.previousElementSibling, 1], [tile.nextElementSibling, -1]] as const) {
        // In a grid, the next one can be on the next line.
        if (beside instanceof HTMLElement && beside.matches("[data-lively]") && Math.abs(beside.getBoundingClientRect().top - top) < 1) motionOf(beside).speed += push * NUDGE;
      }
    };

    const onMove = ({ target, pointerType, clientX, clientY }: PointerEvent) => {
      if (pointerType === "touch") return;
      const tile = target instanceof Element ? target.closest<HTMLElement>("[data-lively]") : null;
      const from = pointer.x;
      pointer = { x: clientX, y: clientY };
      if (tile === on && !tile) return;
      if (calm()) return;
      wake();
      if (tile && tile !== on) land(tile, from);
      on = tile;
      if (on) motionOf(on);
    };
    const onOut = ({ relatedTarget }: PointerEvent) => {
      if (relatedTarget || !on) return;
      wake();
      on = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    // Also when the page scrolls under a pointer that's still.
    document.addEventListener("pointerover", onMove, { passive: true });
    document.addEventListener("pointerout", onOut, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onMove);
      document.removeEventListener("pointerout", onOut);
      cancelAnimationFrame(frame);
    };
  }, []);
}
