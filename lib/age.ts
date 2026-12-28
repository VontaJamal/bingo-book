/** How old someone has to be for a profile. US law has extra rules for anyone younger. */
export const YOUNGEST = 13;

/**
 * Whether this browser's person said they're old enough. Their age itself isn't kept anywhere. It's a cookie, because it
 * has to survive the trip to Google or Apple, and the server looks at it before it makes an account.
 */
export const AGE_COOKIE = "age";

export type AgeAnswer = "ok" | "under";

const HOUR = 60 * 60;
/** Long enough to sign up. The next person on a shared computer is asked again. */
const OK_SECONDS = HOUR;
/** So going back and typing a higher number doesn't work right away. */
const UNDER_SECONDS = 24 * HOUR;

export const toAnswer = (value: string | null | undefined): AgeAnswer | null => (value === "ok" || value === "under" ? value : null);

/** Reads what someone typed, or null when it isn't an age. */
export function answerFor(typed: string): AgeAnswer | null {
  const age = /^\d{1,3}$/.test(typed.trim()) ? Number(typed) : 0;
  if (age < 1 || age > 120) return null;
  return age >= YOUNGEST ? "ok" : "under";
}

/** The line for `document.cookie`. */
export const ageCookie = (answer: AgeAnswer, isSecure: boolean): string =>
  `${AGE_COOKIE}=${answer}; Path=/; Max-Age=${answer === "ok" ? OK_SECONDS : UNDER_SECONDS}; SameSite=Lax${isSecure ? "; Secure" : ""}`;
