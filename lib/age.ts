/** How old someone has to be for a profile. */
export const YOUNGEST = 13;
/** From this age, someone can be in the Village, connect with people and show their profile. Change it here and it changes everywhere. */
export const VILLAGE_AGE = 18;
const OLDEST = 120;

/** Set to `UNDER` in a browser where someone new was too young, for a day, so picking another year doesn't work right away. */
export const AGE_COOKIE = "age";
export const UNDER = "under";
export const UNDER_SECONDS = 24 * 60 * 60;

/** Year and month as one number, like 201004. */
export type Born = number;

/** Accounts from before this were made without the question, or with it already answered. They're asked too, and keep working until then. */
const ASKED_FIRST_SINCE = Date.UTC(2026, 11, 29, 2, 20);

/** How old someone is for sure. The day isn't known, so a birthday counts from the month after it. */
export function ageOf(born: Born, now = new Date()): number {
  const [year, month] = [Math.floor(born / 100), born % 100];
  return now.getUTCFullYear() - year - (now.getUTCMonth() + 1 > month ? 0 : 1);
}

/** Everyone born before this month is old enough for the Village. For the database, which has `born`. */
export const bornBefore = (now = new Date()): Born => (now.getUTCFullYear() - VILLAGE_AGE) * 100 + now.getUTCMonth() + 1;

/** Too young for the Village. Accounts from before the question have no month, and count as old enough. */
export const isTeen = (born: Born | null, now = new Date()): boolean => born !== null && born >= bornBefore(now);

/** Reads what someone picked, or null when nobody alive was born then. */
export function readBorn(month: string, year: string, now = new Date()): Born | null {
  if (!/^([1-9]|1[0-2])$/.test(month) || !/^\d{4}$/.test(year)) return null;
  const born = Number(year) * 100 + Number(month);
  const isLater = born > now.getUTCFullYear() * 100 + now.getUTCMonth() + 1;
  return isLater || ageOf(born, now) > OLDEST ? null : born;
}

/** Signed in for the first time, and not old enough for anything until they've answered. */
export const isUnasked = ({ born, createdAt }: { born: Born | null; createdAt: Date }): boolean => born === null && createdAt.getTime() >= ASKED_FIRST_SINCE;

/** The years someone alive could be born in, the last one first. */
export const bornYears = (now = new Date()): number[] => Array.from({ length: OLDEST + 1 }, (_, i) => now.getUTCFullYear() - i);
