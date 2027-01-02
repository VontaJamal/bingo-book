import { SPOTS } from "./board";
import type { Saved } from "./saved-data";
import type { Into } from "./shelf";

/** What someone goes through right after their first sign-in, in this order. */
export const STEPS = ["into", "pick", "grade", "name", "village", "done"] as const;
export type Step = (typeof STEPS)[number];

export interface Newcomer {
  hasName: boolean;
  isTeen: boolean;
}

/** What's left to ask. Whatever they did before they signed in, like picking their four on the landing page, isn't asked again. */
export function planOf({ board, seen, watch, manga }: Saved, { hasName, isTeen }: Newcomer): Step[] {
  const isKnown = !!manga || !!board || seen.length + watch.length > 0;
  const { four = [], grades = {} } = (manga?.into === "manga" ? manga : board) ?? {};
  const isFull = four.length >= SPOTS;
  const done: Record<Step, boolean> = {
    into: isKnown,
    pick: isFull,
    // Someone who came with all four saw the grading right under them.
    grade: isFull || Object.keys(grades).length > 0,
    name: hasName,
    // Nobody under 18 can be in the Village.
    village: hasName || isTeen,
    done: false,
  };
  return STEPS.filter((step) => !done[step]);
}

/** The step after this one. The Village is about anime, so someone who's only into manga isn't asked about it. */
export const nextStep = (plan: Step[], now: Step, into: Into): Step => plan.slice(plan.indexOf(now) + 1).find((step) => step !== "village" || into !== "manga") ?? "done";
