import { type Anime, isLaterSeason, isPartOf, startsWith } from "./catalog";

/** Enough for everything on Mt. Rushmore. */
export const ROWS = 4;
const WORTH_A_ROW = 4;

/** An anime that people suggest to fans of another one. */
export interface Match {
  anime: Anime;
  /** How many more people agree than disagree. */
  votes: number;
}

export interface Row {
  /** The favorite it's for, by its catalog id. */
  id: number;
  anime: Anime[];
}

/**
 * Whether it's more of the other one. Suggestions don't say what's a sequel, so a longer title counts too: "Demon Slayer:
 * Kimetsu no Yaiba Swordsmith Village Arc". Not after a single word, or "Monster Musume" would go with "Monster".
 */
const continues = (anime: Anime, other: Anime) =>
  isPartOf(anime, { label: other.title, related: [] }) || (/\p{L}\P{L}+\p{L}/u.test(other.title) && startsWith(anime.title, other.title));

/** Strongest first, with one entry for each show: of "Sand Land" and "Sand Land: The Series", the one with more votes. */
function strongestOf(matches: Match[]): Match[] {
  const kept: Match[] = [];
  for (const match of [...matches].sort((a, b) => b.votes - a.votes)) {
    if (isLaterSeason(match.anime.title)) continue;
    if (!kept.some(({ anime }) => continues(anime, match.anime) || continues(match.anime, anime))) kept.push(match);
  }
  return kept;
}

/**
 * A row for each of the best favorites, with the strongest match first. An anime that goes with more than one of
 * them is only in the row where it got the most votes. A favorite with too little to show leaves its row to the next.
 */
export function toSuggestions(favorites: number[], found: ReadonlyMap<number, Match[]>, isKnown: (anime: Anime) => boolean): Row[] {
  const fresh = new Map(favorites.map((id) => [id, strongestOf((found.get(id) ?? []).filter(({ anime, votes }) => votes > 0 && !isKnown(anime)))]));
  let left = favorites;
  for (;;) {
    const ids = left.slice(0, ROWS);
    const strongest = new Map<number, { row: number; votes: number }>();
    for (const row of ids) {
      for (const { anime, votes } of fresh.get(row) ?? []) {
        if (votes > (strongest.get(anime.id)?.votes ?? 0)) strongest.set(anime.id, { row, votes });
      }
    }
    const rows = ids.map((id) => ({
      id,
      anime: (fresh.get(id) ?? [])
        .filter(({ anime }) => strongest.get(anime.id)?.row === id)
        .map(({ anime }) => anime),
    }));
    const thin = rows.find(({ anime }) => anime.length < WORTH_A_ROW);
    if (!thin) return rows;
    left = left.filter((id) => id !== thin.id);
  }
}

/**
 * What goes on the end of a row, from what people suggest to fans of the shows that are in it already. One that goes
 * with more of those counts for more. `shown` is everything in the rows, so nothing is there twice.
 */
export function toMore(found: ReadonlyMap<number, Match[]>, shown: Anime[], isKnown: (anime: Anime) => boolean): Anime[] {
  const taken = new Set(shown.map(({ id }) => id));
  const total = new Map<number, Match>();
  for (const { anime, votes } of [...found.values()].flat()) {
    if (votes > 0 && !taken.has(anime.id)) total.set(anime.id, { anime, votes: votes + (total.get(anime.id)?.votes ?? 0) });
  }
  return strongestOf([...total.values()].filter(({ anime }) => !isKnown(anime)))
    .map(({ anime }) => anime)
    .filter((anime) => !shown.some((one) => continues(anime, one) || continues(one, anime)));
}
