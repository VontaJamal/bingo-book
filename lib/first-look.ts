/**
 * Pages are made ahead of time, so they arrive without knowing who's looking. This runs before
 * anything is drawn and notes on <html> what this browser has saved, and globals.css shows the
 * parts of the page that fit. That way nothing moves once React takes over.
 *
 * It goes into the page as it's written here, so it can't use anything from outside.
 *
 * - `data-member`: signed in, as far as this browser knows. app/account.ts keeps it right after that.
 * - `data-lists`: has shows of their own, so there's news "For you".
 * - `data-watching`: how many shows they've started, up to 3.
 * - `data-wanted`: wants to watch something that's out.
 * - `data-rows`: how many rows of suggestions Discover starts with, up to 3.
 * - `data-elsewhere`: Discover is about to show a studio, or shows to mark as seen.
 */
export const firstLook = (hasAccounts: boolean): string => `(() => {
  const look = document.documentElement.dataset;
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const list = (key) => { const value = read(key); return Array.isArray(value) ? value : []; };
  const note = (key, value) => { if (value) look[key] = value === true ? "" : String(value); };
  const account = read("account"), board = read("board"), seen = list("seen-anime"), watch = list("watch-list");
  const hasList = ${!hasAccounts} || !!account?.isOwner;
  const started = watch.filter((one) => one?.episode !== undefined).length;
  const ranked = board ? new Set([...(board.four ?? []), ...Object.keys(board.grades ?? {})]).size : hasList ? 3 : 0;
  const asked = new URLSearchParams(location.search);
  note("member", !!account);
  note("lists", hasList || seen.length + watch.length > 0);
  note("watching", Math.min(3, started));
  note("wanted", watch.some((one) => one?.episode === undefined && one?.year && one.year <= new Date().getFullYear()));
  note("rows", Math.min(3, ranked));
  note("elsewhere", asked.has("studio") || asked.get("mark") === "seen");
})()`;
