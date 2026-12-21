/** The name isn't settled. Changing it here changes it everywhere accounts mention it. */
export const SITE_NAME = "Bingo Book";

/** Where the profile with this handle is. */
export const profileHref = (handle: string) => `/u/${handle}`;

/** Set by next.config.ts when there's a database. Without one, everything stays in the browser. */
export const HAS_ACCOUNTS = process.env.HAS_ACCOUNTS === "yes";
