import type { Cover } from "./board";

/** What a picture can show: both Mt. Rushmores, one of them, or the four favorites ever. */
export type PictureKind = "both" | "anime" | "manga" | "ever";

export interface PictureShow {
  label: string;
  cover: Cover | null;
  isManga: boolean;
}

/** Someone's fours. One they have nothing to do with is empty. */
export type Fours = Record<Exclude<PictureKind, "both">, PictureShow[]>;

/** The pictures someone can make, best one first. Only whole fours are in them. */
export function picturesOf(fours: Fours, spots: number): PictureKind[] {
  const isWhole = (kind: keyof Fours) => fours[kind].length === spots;
  const one = (["anime", "manga", "ever"] as const).filter(isWhole);
  return isWhole("anime") && isWhole("manga") ? ["both", ...one] : one;
}

/** The part of a cover that fills a box of another shape. `at` is which part stays, from 0 to 1, like object-position. */
export function crop(from: { width: number; height: number }, to: { width: number; height: number }, at: readonly [number, number]) {
  const scale = Math.max(to.width / from.width, to.height / from.height);
  const width = to.width / scale;
  const height = to.height / scale;
  return { x: (from.width - width) * at[0], y: (from.height - height) * at[1], width, height };
}

/** Words on at most `most` lines no wider than `width`. What doesn't fit ends in "…". */
export function wrap(text: string, width: number, most: number, measure: (line: string) => number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines.at(-1);
    if (last !== undefined && measure(`${last} ${word}`) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  const kept = lines.slice(0, most);
  return kept.map((line, i) => {
    const isCut = i === most - 1 && lines.length > most;
    if (!isCut && measure(line) <= width) return line;
    const letters = [...line];
    while (letters.length > 1 && measure(`${letters.join("").trimEnd()}…`) > width) letters.pop();
    return `${letters.join("").trimEnd()}…`;
  });
}
