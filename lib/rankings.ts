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

const isGrade = (grade: string): grade is Grade =>
  (GRADES as readonly string[]).includes(grade);

/** Throws when a list contradicts itself, so a bad edit fails the build instead of dropping a show. */
export function checked(list: AnimeList): AnimeList {
  const grades = new Map<string, string>();
  for (const { name, grade } of list.anime) {
    if (grades.has(name)) throw new Error(`"${name}" is listed twice`);
    if (grade === RUSHMORE && !list.mt_rushmore.includes(name)) {
      throw new Error(`"${name}" is graded ${RUSHMORE} but isn't in mt_rushmore`);
    }
    if (grade !== RUSHMORE && !isGrade(grade)) throw new Error(`"${name}" has an unknown grade: ${grade}`);
    grades.set(name, grade);
  }

  if (list.total !== list.anime.length) {
    throw new Error(`total says ${list.total} but the list has ${list.anime.length} shows`);
  }
  if (new Set(list.mt_rushmore).size !== 4 || list.mt_rushmore.length !== 4) {
    throw new Error("Mt. Rushmore needs exactly 4 different shows");
  }
  const wrong = list.mt_rushmore.find((name) => grades.get(name) !== RUSHMORE);
  if (wrong !== undefined) throw new Error(`"${wrong}" is on Mt. Rushmore but isn't graded ${RUSHMORE}`);
  return list;
}
