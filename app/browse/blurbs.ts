import { type Blurb, CatalogBusyError, fetchBlurbs } from "../../lib/catalog";

/** AniList's most for one request. */
const AT_ONCE = 50;

const known = new Map<number, Blurb | null>();
const asked = new Map<number, Promise<void>>();
/** AniList said it's full until then. */
let busyUntil = 0;

/** What's known about a show: null when the catalog has nothing on it, undefined when it hasn't been asked. */
export const blurbOf = (id: number): Blurb | null | undefined => known.get(id);

/** Asks about a show, and in the same request about the ones after it, which are likely to be next. */
export function loadBlurb(id: number, after: number[]): Promise<void> {
  if (known.has(id)) return Promise.resolve();
  const before = asked.get(id);
  if (before) return before;
  if (Date.now() < busyUntil) return Promise.reject(new Error("The catalog is busy"));

  const ids = [...new Set([id, ...after])].filter((one) => !known.has(one) && !asked.has(one)).slice(0, AT_ONCE);
  const request = fetchBlurbs(ids)
    .then((found) => {
      for (const one of ids) known.set(one, found.get(one) ?? null);
    })
    .catch((error: unknown) => {
      if (error instanceof CatalogBusyError) busyUntil = Date.now() + error.retryAfterSeconds * 1000;
      throw error;
    })
    .finally(() => {
      for (const one of ids) asked.delete(one);
    });
  for (const one of ids) asked.set(one, request);
  return request;
}
