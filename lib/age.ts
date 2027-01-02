/** How old someone has to be for a profile. */
export const YOUNGEST = 13;
/** From this age, someone can be in the Village, connect with people and show their profile. Change it here and it changes everywhere. */
export const VILLAGE_AGE = 18;
const OLDEST = 120;

/** Set to `UNDER` in a browser where someone new was too young, for a day, so picking another year doesn't work right away. */
export const AGE_COOKIE = "age";
export const UNDER = "under";
export const UNDER_SECONDS = 24 * 60 * 60;

/** The date as one number, like 20100415. Whoever answered when the question was only about the month has that, like 201004. */
export type Born = number;
const FULL = 1_000_000;

/** Accounts from before this were made without the question, or with it already answered. They're asked too, and keep working until then. */
const ASKED_FIRST_SINCE = Date.UTC(2026, 11, 29, 2, 20);

/** The date as one number. Nobody gets a birthday early: it starts once no place on Earth is still on the day before. */
function dayOf(now: Date): Born {
  const last = new Date(now.getTime() - 12 * 60 * 60 * 1000);
  return last.getUTCFullYear() * 10_000 + (last.getUTCMonth() + 1) * 100 + last.getUTCDate();
}

/** How old someone is for sure. With only a month, their birthday counts from the month after it. */
export const ageOf = (born: Born, now = new Date()): number => Math.floor((dayOf(now) - (born < FULL ? born * 100 + 99 : born)) / 10_000);

/** Old enough for the Village, for the database: a full date up to `day`, or only a month before `month`. */
export function grownUp(now = new Date()): { full: Born; day: Born; month: Born } {
  const day = dayOf(now) - VILLAGE_AGE * 10_000;
  return { full: FULL, day, month: Math.floor(day / 100) };
}

/** Too young for the Village. Accounts from before the question have no date, and count as old enough. */
export const isTeen = (born: Born | null, now = new Date()): boolean => born !== null && ageOf(born, now) < VILLAGE_AGE;

/** Sure to be old enough, for what's only for grown-ups. An account that never said when they were born isn't. */
export const isGrown = (born: Born | null, now = new Date()): boolean => born !== null && !isTeen(born, now);

/** Whether a month has a day, like February 29 only in some years. Without a year, any year will do. */
export const hasDay = (month: string, day: string, year = "2000"): boolean => Number(day) <= new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate();

/** Reads what someone picked, or null when nobody alive was born then. */
export function readBorn(month: string, day: string, year: string, now = new Date()): Born | null {
  if (!/^([1-9]|1[0-2])$/.test(month) || !/^([1-9]|[12]\d|3[01])$/.test(day) || !/^\d{4}$/.test(year) || !hasDay(month, day, year)) return null;
  const born = Number(year) * 10_000 + Number(month) * 100 + Number(day);
  const today = now.getUTCFullYear() * 10_000 + (now.getUTCMonth() + 1) * 100 + now.getUTCDate();
  return born > today || ageOf(born, now) > OLDEST ? null : born;
}

/** Signed in for the first time, and not old enough for anything until they've answered. */
export const isUnasked = ({ born, createdAt }: { born: Born | null; createdAt: Date }): boolean => born === null && createdAt.getTime() >= ASKED_FIRST_SINCE;

/** The years someone alive could be born in, the last one first. */
export const bornYears = (now = new Date()): number[] => Array.from({ length: OLDEST + 1 }, (_, i) => now.getUTCFullYear() - i);
