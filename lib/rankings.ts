export const RUSHMORE = "MT. RUSHMORE";

/** Best to worst. Mt. Rushmore sits above the scale, not on it. */
export const GRADES = [
  "S+", "S", "S-",
  "A+", "A", "A-",
  "B+", "B", "B-",
  "C+", "C", "C-",
  "D+", "D", "D-",
  "F+", "F",
] as const;

export type Grade = (typeof GRADES)[number];

export interface Show {
  name: string;
  grade: string;
  note?: string;
  includes?: string;
}

export interface AnimeList {
  owner: string;
  mt_rushmore: string[];
  total: number;
  anime: Show[];
}

export interface Tier {
  grade: Grade;
  shows: Show[];
}

export interface Rankings {
  owner: string;
  total: number;
  rushmore: Show[];
  tiers: Tier[];
}

const isGrade = (grade: string): grade is Grade =>
  (GRADES as readonly string[]).includes(grade);

/**
 * Groups the list for display. Throws when the list contradicts itself, so a
 * bad edit fails the build instead of silently dropping a show from the page.
 */
export function buildRankings(list: AnimeList): Rankings {
  const byName = new Map<string, Show>();
  const byGrade = new Map<Grade, Show[]>();

  for (const show of list.anime) {
    if (byName.has(show.name)) throw new Error(`"${show.name}" is listed twice`);
    byName.set(show.name, show);

    if (show.grade === RUSHMORE) {
      if (!list.mt_rushmore.includes(show.name)) {
        throw new Error(`"${show.name}" is graded ${RUSHMORE} but isn't in mt_rushmore`);
      }
    } else if (isGrade(show.grade)) {
      byGrade.set(show.grade, [...(byGrade.get(show.grade) ?? []), show]);
    } else {
      throw new Error(`"${show.name}" has an unknown grade: ${show.grade}`);
    }
  }

  if (list.total !== list.anime.length) {
    throw new Error(`total says ${list.total} but the list has ${list.anime.length} shows`);
  }
  if (new Set(list.mt_rushmore).size !== 4 || list.mt_rushmore.length !== 4) {
    throw new Error("Mt. Rushmore needs exactly 4 different shows");
  }

  const rushmore = list.mt_rushmore.map((name) => {
    const show = byName.get(name);
    if (show?.grade !== RUSHMORE) {
      throw new Error(`"${name}" is on Mt. Rushmore but isn't graded ${RUSHMORE}`);
    }
    return show;
  });

  const tiers = GRADES.flatMap((grade) => {
    const shows = byGrade.get(grade);
    return shows
      ? [{ grade, shows: [...shows].sort((a, b) => a.name.localeCompare(b.name, "en")) }]
      : [];
  });

  return { owner: list.owner, total: list.total, rushmore, tiers };
}
