/** Changing it here changes it in the menu, the browser tab and the emails. */
export const SITE_NAME = "Kageville";

/** What it does, for search engines. */
export const DESCRIPTION = "Grade every anime you’ve seen, put four on your Mt. Rushmore, and find what to watch next. Connect with people who love the same shows. There are clubs too, if that’s your thing.";

/** The big words at the bottom of every page, and the plain line under them. */
export const MOTTO = ["Rank it.", "Share it.", "Find your village."];
export const FOOTER_LINE = "Grade your anime and manga, and find people with your taste. There are clubs too, if that’s your thing.";

/** The same, at the bottom of the manga pages. */
export const MANGA_DESCRIPTION = "Grade every manga you’ve read, put four on your Mt. Rushmore, and find what to read next.";

/** Where people can write to. It's on the privacy page, so it has to work before that page goes up. */
export const CONTACT_EMAIL = "thekage@kageville.com";

/** What the browser tab says on a page. app/layout.tsx does this for every page that has a title of its own. */
export const tabTitle = (page: string) => `${page} · ${SITE_NAME}`;

/** Where the profile with this handle is. */
export const profileHref = (handle: string) => `/u/${handle}`;

/** Set by next.config.ts when there's a database. Without one, everything stays in the browser. */
export const HAS_ACCOUNTS = process.env.HAS_ACCOUNTS === "yes";
