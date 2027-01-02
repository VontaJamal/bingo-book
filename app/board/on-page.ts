import type { Side } from "../../lib/shelf";

/** Every part of the page that belongs to a board has `data-board` with its side, or is in something that has. One page can show both. */
const isOf = (side: Side) => (element: Element): boolean => element.closest("[data-board]")?.getAttribute("data-board") === side;

/** The covers that a board has on the page, by name. */
export const coversOf = (side: Side): Map<string | undefined, Element | null> =>
  new Map([...document.querySelectorAll<HTMLElement>("main [data-show]")].filter(isOf(side)).map((show) => [show.dataset.show, show.querySelector(".art")]));

/** The letters next to a board's rows, by grade. */
export const lettersOf = (side: Side): Map<string | undefined, Element | null> =>
  new Map([...document.querySelectorAll<HTMLElement>("main .row[data-grade]")].filter(isOf(side)).map((row) => [row.dataset.grade, row.querySelector(".tag h2")]));
