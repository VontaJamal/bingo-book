import type { Cover, Whole } from "./board";
import type { Saved } from "./saved-data";
import { nameOf, SHOWS } from "./shows";

/*
 * What someone saves comes from their browser, words and all. Other people only get to see the
 * catalog's own words, or a title could carry a message.
 */

/** What the catalog calls an anime, or undefined when that isn't known. */
export type TitleOf = (id: number) => string | undefined;

/** For an anime the catalog can't tell about right now. It still has its cover, and its page. */
export const UNTITLED = "Untitled";

/** AniList also has pictures that people uploaded themselves. Those are in other folders. */
const COVER = /^https:\/\/s4\.anilist\.co\/file\/anilistcdn\/media\/(?:anime|manga)\/cover\/[a-z]+\/[\w.-]+$/i;
export const toCover = (address: unknown): string => (typeof address === "string" && COVER.test(address) ? address : "");
const toColor = (color: unknown): string | null => (typeof color === "string" && /^#[\da-f]{3,8}$/i.test(color) ? color : null);
const toNumber = (value: unknown): number | null => (Number.isSafeInteger(value) ? (value as number) : null);

const LISTED = new Set(SHOWS.map(({ label }) => label));
const isLetter = (one: string | undefined) => !!one && /[\p{L}\p{N}]/u.test(one);

/** Whether a name is a piece of a title in whole words, letter for letter: "Naruto" in "Naruto: Shippuden". */
export function isIn(title: string, name: string): boolean {
  if (!isLetter(name[0])) return title === name;
  const [all, piece] = [title.toLowerCase(), name.toLowerCase()];
  for (let at = all.indexOf(piece); at >= 0; at = all.indexOf(piece, at + 1)) {
    if (!isLetter(all[at - 1]) && !isLetter(all[at + piece.length])) return true;
  }
  return false;
}

/** What a show is called to others: the name it was saved with when that's from a real title, like a franchise's, or else its own title. */
export const labelFrom = (label: string, main: number | null, ids: number[], titleOf: TitleOf): string =>
  LISTED.has(label) || ids.some((id) => isIn(titleOf(id) ?? "", label)) ? label : ((main === null ? undefined : titleOf(main)) ?? UNTITLED);

/** The catalog id behind a name on the board. */
const idOf = (name: string): number | null => {
  const [, id] = /^anime-(\d{1,9})$/.exec(name) ?? [];
  return id ? Number(id) : (SHOWS.find((show) => show.name === name)?.id ?? null);
};

function cleanWhole(name: string, { label, ids, cover }: Whole, titleOf: TitleOf): Whole {
  const main = idOf(name);
  const large = toCover(cover?.large);
  const clean: Cover | null = cover && large
    ? { id: cover.id, title: titleOf(cover.id) ?? UNTITLED, large, extraLarge: toCover(cover.extraLarge) || large, color: toColor(cover.color) }
    : null;
  return { label: labelFrom(label, main, main === null ? ids : [main, ...ids], titleOf), ids, cover: clean };
}

/** What someone saved, with nothing in it that they could have written themselves, except why their favorite is their favorite. */
export function clean({ board, seen, watch }: Pick<Saved, "board" | "seen" | "watch">, titleOf: TitleOf): Saved {
  const cleanAnime = <One extends Saved["watch"][number]>({ id, cover, color, year, starts, isSequel, episode }: One) => ({
    id,
    title: titleOf(id) ?? UNTITLED,
    cover: toCover(cover),
    color: toColor(color),
    year: toNumber(year),
    isSequel: isSequel === true,
    ...(toNumber(starts) !== null && { starts: toNumber(starts)! }),
    ...(episode !== undefined && { episode }),
  });
  const favorite = board?.favorite;
  return {
    board: board && {
      ...board,
      ...(board.whole && { whole: Object.fromEntries(Object.entries(board.whole).map(([name, whole]) => [name, cleanWhole(name, whole, titleOf)])) }),
      ...(favorite && { favorite: { ...favorite, ...(favorite.whole && { whole: cleanWhole(favorite.name, favorite.whole, titleOf) }) } }),
    },
    seen: seen.map(cleanAnime),
    watch: watch.map(cleanAnime),
    hidden: [],
    manga: null,
  };
}

/** Everything in there that has a title, what's shown first in front. A franchise's parts are only asked about when its name isn't from a title that's known. */
export function idsIn({ board, seen, watch }: Pick<Saved, "board" | "seen" | "watch">, titleOf: TitleOf): number[] {
  const wholes = [...Object.entries(board?.whole ?? {}), ...(board?.favorite?.whole ? [[board.favorite.name, board.favorite.whole] as const] : [])];
  const first = [...(board?.four ?? []), ...(board?.favorite ? [board.favorite.name] : [])].flatMap((name) => idOf(name) ?? []);
  const graded = new Set(Object.keys(board?.grades ?? {}));
  return [...new Set([
    ...first,
    ...wholes.flatMap(([name, { label, ids, cover }]) => [
      ...(LISTED.has(label) || [idOf(name) ?? 0, ...ids].some((id) => isIn(titleOf(id) ?? "", label)) ? [] : ids),
      ...(cover ? [cover.id] : []),
    ]),
    ...watch.map(({ id }) => id).reverse(),
    ...seen.map(({ id }) => id).sort((a, b) => Number(graded.has(nameOf(b))) - Number(graded.has(nameOf(a)))),
  ])];
}
