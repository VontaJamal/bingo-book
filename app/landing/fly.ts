import { animate, spring } from "animejs";

/** Moves an element in from where a cover was, on a spring. */
export function flyFrom(element: HTMLElement, box: DOMRect) {
  const to = element.getBoundingClientRect();
  element.style.zIndex = "4";
  animate(element, {
    x: [box.left + box.width / 2 - to.left - to.width / 2, 0],
    y: [box.top + box.height / 2 - to.top - to.height / 2, 0],
    scale: [box.width / to.width, 1],
    ease: spring({ stiffness: 210, damping: 22 }),
    onComplete: () => { element.style.zIndex = ""; },
  });
}
