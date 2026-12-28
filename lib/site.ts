/** Changing it here changes it in the menu, the browser tab and the emails. */
export const SITE_NAME = "Kageville";

/** What the browser tab says on a page. app/layout.tsx does this for every page that has a title of its own. */
export const tabTitle = (page: string) => `${page} · ${SITE_NAME}`;

/** Where the profile with this handle is. */
export const profileHref = (handle: string) => `/u/${handle}`;

/** Set by next.config.ts when there's a database. Without one, everything stays in the browser. */
export const HAS_ACCOUNTS = process.env.HAS_ACCOUNTS === "yes";
