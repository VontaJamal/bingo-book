import type { Whole } from "../../lib/board";
import { startsWith } from "../../lib/catalog";
import { fetchFranchise, type Franchise, isFranchise, type Part, toWhole } from "../../lib/franchise";
import { factsFor, type Show, toLarge } from "../../lib/shows";

/** After this long, it goes on with what it knows. */
const PATIENCE_MS = 6000;

/** What the site has saved about a show's franchise, for when AniList can't be asked. */
function savedFranchise(show: Show): Franchise | null {
  const facts = factsFor(show.name);
  if (!facts || facts.related.length === 0) return null;
  const parts: Part[] = facts.related.map(({ id, title, year, format, cover }) => ({
    id, title, year, format, cover: { id, title, large: cover, extraLarge: toLarge(cover), color: null },
  }));
  if (show.id !== null && show.cover) parts.unshift({ id: show.id, title: show.label, year: facts.year, format: facts.format, cover: show.cover });
  return { label: show.label, parts };
}

const sameTitle = (a: string, b: string) => startsWith(a, b) && startsWith(b, a);

/** Everything a show belongs to, or null when it's the only one. */
export async function findFranchise(show: Show, signal?: AbortSignal, patience = PATIENCE_MS): Promise<Franchise | null> {
  const { id } = show;
  if (id === null) return savedFranchise(show);
  const late = AbortSignal.timeout(patience);
  const found = await fetchFranchise(id, signal ? AbortSignal.any([signal, late]) : late).then(
    (found) => (sameTitle(found.label, show.label) ? { ...found, label: show.label } : found),
    () => savedFranchise(show),
  );
  return found && isFranchise(found, id) ? found : null;
}

/** What a show stands for on Mt. Rushmore unless someone says otherwise: its whole franchise, under its own cover. */
export async function findWhole(show: Show, patience?: number): Promise<Whole | null> {
  const franchise = await findFranchise(show, undefined, patience);
  return franchise && toWhole(franchise, show.cover);
}
