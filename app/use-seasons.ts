import { useEffect, useState } from "react";
import { readShow, type SavedSeason, type SeasonedShow } from "../lib/seasons";
import { dayOf } from "../lib/watching";

const shows = new Map<number, SeasonedShow>();
let loading: Promise<void> | undefined;

/** Loads which anime are seasons of the same show. It comes with the site, so it's quick. */
export const loadSeasons = (): Promise<void> => (loading ??= import("../data/seasons.json").then(({ default: saved }) => {
  const today = dayOf(new Date());
  for (const one of saved as unknown as SavedSeason[][]) {
    const show = readShow(one, today);
    for (const { id } of show.seasons) shows.set(id, show);
  }
}).catch(() => { loading = undefined; }));

/** The show an anime is a season of, or undefined for one that's all there is, and before they're in. */
export const showOf = (id: number): SeasonedShow | undefined => shows.get(id);

/** Whether two anime are seasons of the same show. */
export const isSameShow = (one: number, other: number): boolean => one === other || (shows.has(one) && shows.get(one) === shows.get(other));

/** Whether they're in. Without them every season is by itself, so when they don't load that counts too. */
export function useSeasons(): boolean {
  const [isIn, setIsIn] = useState(shows.size > 0);
  useEffect(() => { void loadSeasons().then(() => setIsIn(true)); }, []);
  return isIn;
}
