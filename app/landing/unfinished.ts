import type { Anime } from "../../lib/catalog";
import type { Picks } from "../../lib/landing";

/** What someone has done on the landing page so far, before it's kept with their list. */
interface Unfinished {
  four: (Anime | null)[];
  graded: Picks["graded"];
  skipped: number[];
}

const KEY = "landing";

/** Holds on to it until the tab closes, so a reload doesn't lose it. */
export function holdPicks(picks: Unfinished) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(picks));
  } catch {
    // This browser refuses storage, so it lasts until the page does.
  }
}

export function heldPicks(): Unfinished | null {
  try {
    const picks = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Partial<Unfinished> | null;
    if (picks?.four?.length !== 4 || !Array.isArray(picks.graded) || !Array.isArray(picks.skipped)) return null;
    return { four: picks.four, graded: picks.graded, skipped: picks.skipped };
  } catch {
    return null;
  }
}

export function dropPicks() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was held.
  }
}
