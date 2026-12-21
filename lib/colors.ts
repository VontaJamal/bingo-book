import type { Grade } from "./rankings";

/** Fire to ice, no greens, with a step for every plus and minus. [ground, text] */
export const COLORS: Record<Grade, readonly [string, string]> = {
  "S+": ["#ff2a17", "#fff"], S: ["#dd1c0d", "#fff"], "S-": ["#b0160a", "#fff"],
  "A+": ["#ff8a2b", "#1c0a00"], A: ["#e4680f", "#1c0a00"], "A-": ["#b64f08", "#fff"],
  "B+": ["#e3b04a", "#1c1000"], B: ["#bb8a45", "#1c1000"], "B-": ["#8a6946", "#fff"],
  "C+": ["#93a8bb", "#0a1420"], C: ["#66849f", "#0a1420"], "C-": ["#486688", "#fff"],
  "D+": ["#4c69db", "#fff"], D: ["#3a52b8", "#fff"], "D-": ["#2f4298", "#fff"],
  "F+": ["#2c377c", "#fff"], F: ["#262d5c", "#fff"],
};
