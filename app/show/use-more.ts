import { useEffect, useState } from "react";
import type { ShowFacts } from "../../lib/board";
import { startsWith } from "../../lib/catalog";
import { fetchFranchise, moreOf, type Part } from "../../lib/franchise";
import type { SeasonedShow } from "../../lib/seasons";
import { loadSeasons, showOf, useSeasons } from "../use-seasons";

/** After this long, the page goes on with what's linked to the anime itself. */
const PATIENCE_MS = 6000;

/** The franchises found since the site was opened, by each anime in them, so going from film to film asks once. */
const known = new Map<number, Part[]>();

/** An anime by itself, or the first season of its show, so every season has the same films. */
const startOf = (id: number) => showOf(id)?.seasons[0]!.id ?? id;

async function find(id: number, related: number[], signal: AbortSignal): Promise<void> {
  await loadSeasons();
  const start = startOf(id);
  if (known.has(start)) return;
  const seasonsOf = (one: number) => showOf(one)?.seasons.map((season) => season.id) ?? [];
  const { label, parts } = await fetchFranchise(start, signal, (one) => [...seasonsOf(one), ...(one === start ? related.flatMap((other) => [other, ...seasonsOf(other)]) : [])]);
  known.set(start, parts);
  // A crossover is in here too, and has another franchise of its own.
  for (const part of parts) if (startsWith(part.title, label) && !known.has(startOf(part.id))) known.set(startOf(part.id), parts);
}

/** What goes with an anime. `isLooking` until its whole franchise is in, or isn't going to be. */
export function useMore(id: number | null, related: ShowFacts["related"], seasoned: SeasonedShow | undefined): { more: ShowFacts["related"]; isLooking: boolean } {
  useSeasons();
  const [settled, setSettled] = useState<number | null>(null);
  const start = id === null ? null : startOf(id);
  // An anime that nothing is linked to has no franchise to look for.
  const isAlone = start === null || (related.length === 0 && !seasoned);
  const parts = start === null ? undefined : known.get(start);

  useEffect(() => {
    if (isAlone || parts) return;
    const controller = new AbortController();
    const timer = setTimeout(() => { controller.abort(); setSettled(start); }, PATIENCE_MS);
    find(start, related.map((one) => one.id), controller.signal)
      .catch(() => {}) // The page is complete without it.
      .finally(() => { clearTimeout(timer); if (!controller.signal.aborted) setSettled(start); });
    return () => { clearTimeout(timer); controller.abort(); };
  }, [start, isAlone, parts]);

  if (id === null) return { more: related, isLooking: false };
  return { more: moreOf(id, related, parts ?? [], seasoned, showOf), isLooking: !isAlone && !parts && settled !== start };
}
