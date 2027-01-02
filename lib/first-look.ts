/**
 * Pages are made ahead of time, so they arrive without knowing who's looking. This runs before
 * anything is drawn and notes on <html> what this browser has saved, and globals.css shows the
 * parts of the page that fit. That way nothing moves once React takes over.
 *
 * It goes into the page as it's written here, so it can't use anything from outside.
 *
 * - `data-member`: signed in, as far as this browser knows. app/account.ts keeps it right after that.
 * - `data-lists`: has shows of their own, so there's news "For you".
 * - `data-watching`: how many shows they've started, up to 6.
 * - `data-wanted`: how many shows are in Up Next, up to 6.
 * - `data-four`: how many shows are on their Mt. Rushmore.
 * - `data-rows`: how many rows of suggestions Discover starts with, up to 4: useSuggestions decides that.
 * - `data-into`: "anime", "manga" or "both", when they've said. app/side.tsx keeps it right after that.
 * - `data-ever`: how many of their four favorites ever they've picked. app/side.tsx keeps that right too.
 * - `data-elsewhere`: Discover is about to show a studio, what they've hidden, or shows to mark as seen.
 * - `data-folded`: they keep Your Village folded on their own page. app/connect/use-fold.ts changes it.
 *
 * It also puts the color they picked on the page: app/accent.tsx keeps its shades ready under "shades".
 */
export const firstLook = (hasAccounts: boolean): string => `(() => {
  const look = document.documentElement.dataset;
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const list = (key) => { const value = read(key); return Array.isArray(value) ? value : []; };
  const note = (key, value) => { if (value) look[key] = value === true ? "" : String(value); };
  for (const [name, shade] of Object.entries(read("shades") ?? {})) document.documentElement.style.setProperty(name, shade);
  const account = read("account"), board = read("board"), seen = list("seen-anime"), watch = list("watch-list");
  const hasList = ${!hasAccounts} || !!account?.isOwner;
  const started = watch.filter((one) => one?.episode !== undefined).length;
  const ranked = board ? new Set([...(board.four ?? []), ...Object.keys(board.grades ?? {})]).size : hasList ? 4 : 0;
  const now = new Date(), today = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const isOut = ({ year, starts }) => !!year && (starts === undefined ? year <= now.getFullYear() : starts <= today);
  const asked = new URLSearchParams(location.search);
  note("member", !!account);
  note("lists", hasList || seen.length + watch.length > 0);
  note("watching", Math.min(6, started));
  note("wanted", Math.min(6, watch.filter((one) => one && one.episode === undefined && isOut(one)).length));
  note("four", board ? Math.min(4, (board.four ?? []).length) : hasList ? 4 : 0);
  note("rows", Math.min(4, ranked));
  note("into", read("manga")?.into);
  note("ever", (read("manga")?.ever ?? []).length);
  note("folded", read("village-folded") === true);
  note("elsewhere", asked.has("studio") || asked.get("show") === "hidden" || asked.get("mark") === "seen");
})()`;
