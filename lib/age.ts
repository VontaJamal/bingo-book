/** How old someone has to be for a profile. */
export const YOUNGEST = 13;
/** From this age, someone can be in the Village, connect with people and show their profile. Change it here and it changes everywhere. */
export const VILLAGE_AGE = 18;
const OLDEST = 120;

/**
 * What this browser's person said about when they were born: the month, or only that they're too young. It's a cookie, because
 * it has to survive the trip to Google or Apple, and the server looks at it before it makes an account.
 */
export const AGE_COOKIE = "age";

/** Year and month as one number, like 201004. */
export type Born = number;
export type AgeAnswer = Born | "under";

const HOUR = 60 * 60;
/** Long enough to sign up, and the server takes it away once there's an account. */
const BORN_SECONDS = HOUR;
/** So going back and typing another year doesn't work right away. */
const UNDER_SECONDS = 24 * HOUR;

/** How old someone is for sure. The day isn't known, so a birthday counts from the month after it. */
export function ageOf(born: Born, now = new Date()): number {
  const [year, month] = [Math.floor(born / 100), born % 100];
  return now.getUTCFullYear() - year - (now.getUTCMonth() + 1 > month ? 0 : 1);
}

/** Everyone born before this month is old enough for the Village. For the database, which has `born`. */
export const bornBefore = (now = new Date()): Born => (now.getUTCFullYear() - VILLAGE_AGE) * 100 + now.getUTCMonth() + 1;

/** Too young for the Village. Accounts from before the question have no month, and count as old enough. */
export const isTeen = (born: Born | null, now = new Date()): boolean => born !== null && born >= bornBefore(now);

/** Reads what someone picked and typed, or null when nobody alive was born then. */
export function readBorn(month: string, year: string, now = new Date()): Born | null {
  if (!/^([1-9]|1[0-2])$/.test(month) || !/^\d{4}$/.test(year.trim())) return null;
  const born = Number(year) * 100 + Number(month);
  const isLater = born > now.getUTCFullYear() * 100 + now.getUTCMonth() + 1;
  return isLater || ageOf(born, now) > OLDEST ? null : born;
}

/** The answer of someone new. If they're too young, the month isn't kept. */
export function answerFor(month: string, year: string, now = new Date()): AgeAnswer | null {
  const born = readBorn(month, year, now);
  return born && ageOf(born, now) < YOUNGEST ? "under" : born;
}

/** Reads the cookie. Anyone can write what they like in there, so it's checked again. */
export function toAnswer(value: string | null | undefined, now = new Date()): AgeAnswer | null {
  if (value === "under") return value;
  const [, year = "", month = ""] = /^(\d{4})(\d{2})$/.exec(value ?? "") ?? [];
  return answerFor(month.replace(/^0/, ""), year, now);
}

/** The line for `document.cookie`. */
export const ageCookie = (answer: AgeAnswer, isSecure: boolean): string =>
  `${AGE_COOKIE}=${answer}; Path=/; Max-Age=${answer === "under" ? UNDER_SECONDS : BORN_SECONDS}; SameSite=Lax${isSecure ? "; Secure" : ""}`;
