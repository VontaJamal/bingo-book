import type { Side } from "../../lib/shelf";

/** What a board has on the page. Its parts can be in different places, and each is in something that has `data-board` with its side. */
export const partsOf = (side: Side, selector: string): HTMLElement[] =>
  [...document.querySelectorAll<HTMLElement>(selector)].filter((part) => part.closest("[data-board]")?.getAttribute("data-board") === side);
