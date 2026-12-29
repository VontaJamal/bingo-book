import { animate, createTimeline, random, spring } from "animejs";

const COLORS = ["#e8160c", "#ffd84a", "#f4f1ea"];
/** A spark with four points, and two slanted scraps like everything else on the site. */
const SHAPES = [
  "polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%)",
  "polygon(35% 0, 100% 0, 65% 100%, 0 100%)",
  "polygon(0 20%, 100% 0, 80% 100%)",
];
/** Buttons lean like this in board.css, and a transform of their own would straighten them. */
const LEAN = "-9deg";
/** When the last cover has landed, and how far apart the covers go up. */
const LANDED = 460;
const APART = 110;

const pickOne = <T,>(all: readonly T[]): T => all[random(0, all.length - 1)]!;

/** Throws bits out of a point in `air`. They fly up and out, then fall. */
export function burst(air: HTMLElement, x: number, y: number, count: number, reach: number) {
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("i");
    const size = random(14, 36);
    const [out, up] = [random(-reach, reach), random(reach * 0.4, reach * 1.1)];
    Object.assign(bit.style, { left: `${x - size / 2}px`, top: `${y - size / 2}px`, width: `${size}px`, height: `${size}px`, background: pickOne(COLORS), clipPath: pickOne(SHAPES) });
    air.append(bit);
    const duration = random(750, 1150);
    animate(bit, {
      x: { to: out, duration, ease: "outQuart" },
      y: [{ to: -up, duration: duration * 0.4, ease: "outQuad" }, { to: reach * 0.5, duration: duration * 0.6, ease: "inQuad" }],
      rotate: { to: random(-260, 260), duration, ease: "outQuad" },
      scale: [{ from: 0, to: 1, duration: 130, ease: "outBack" }, { to: 0, duration: 260, delay: duration - 390, ease: "inQuad" }],
      onComplete: () => bit.remove(),
    });
  }
}

/** All four are up: they hop one after another, each throwing bits, and the last hop goes to the button that saves them. */
export function celebrate(hero: HTMLElement, air: HTMLElement): () => void {
  const covers = [...hero.querySelectorAll<HTMLElement>(".spots li > button")];
  const save = hero.querySelector<HTMLElement>(".keep-four");
  /** Measured as it hops, because the page may have been scrolled or resized since. */
  const throwFrom = (element: HTMLElement, count: number, reach: number, down = 0) => {
    const [box, around] = [element.getBoundingClientRect(), air.getBoundingClientRect()];
    burst(air, box.left + box.width / 2 - around.left, box.top + box.height * down - around.top, count, reach);
  };
  const party = createTimeline({ onComplete: (all) => all.revert() });
  covers.forEach((cover, i) => {
    const at = LANDED + i * APART;
    party
      .add(cover, { y: -22, scale: 1.03, rotate: i % 2 ? 1.2 : -1.2, duration: 130, ease: "outQuad" }, at)
      .add(cover, { y: 0, scale: 1, rotate: 0, ease: spring({ stiffness: 420, damping: 13 }) }, at + 130)
      .call(() => throwFrom(cover, 12, Math.min(190, cover.offsetWidth * 0.7), 0.06), at + 60);
  });
  if (save) {
    const at = LANDED + covers.length * APART + 120;
    party
      .add(save, { skewX: [LEAN, LEAN], scale: 1.14, duration: 130, ease: "outQuad" }, at)
      .add(save, { scale: 1, ease: spring({ stiffness: 380, damping: 11 }) }, at + 130)
      .call(() => throwFrom(save, 12, 110, 0.5), at + 60);
  }
  return () => {
    party.revert();
    air.replaceChildren();
  };
}
