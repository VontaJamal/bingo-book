import { useEffect, useState } from "react";
import { type Anime, fetchPage, namesOf, type SavedCategory, type SavedRows } from "../../lib/catalog";
import { searched } from "../../lib/search";
import { oneEach } from "../../lib/seasons";
import { showOf, loadSeasons } from "../use-seasons";

/** The best known shows, which come with the site, most popular first. */
export const famous = new Map<number, Anime>();
let loading: Promise<void> | undefined;
let naming: Promise<void> | undefined;

const load = () => (loading ??= Promise.all([import("../../data/catalog.json"), import("../../data/rows.json"), loadSeasons()]).then(([{ default: categories }, { default: rows }]) => {
  for (const { anime } of Object.values(categories) as SavedCategory[]) for (const one of anime) famous.set(one.id, one);
  for (const one of Object.values((rows as SavedRows).anime)) if (!famous.has(one.id)) famous.set(one.id, one);
}));

/** What's saved only has the title people see. This asks what else the 100 most popular are called, so "shinge" finds Attack on Titan. */
const nameThem = () => (naming ??= Promise.all([1, 2].map((page) => fetchPage({ category: "popular" }, page))).then(() => {}));

/** Loads the shows that come with the site once they're wanted. Goes up with everything that's in: the shows, and then their other names. */
export function useSavedShows(isWanted = true): number {
  const [step, setStep] = useState(famous.size > 0 ? 1 : 0);
  useEffect(() => {
    if (!isWanted) return;
    load().then(() => setStep((now) => Math.max(now, 1)), () => { loading = undefined; });
    // Without them, whole words still work, so a failure stays quiet.
    // The names can come in first, and without the shows there's nothing to find with them yet.
    nameThem().then(() => load().then(() => setStep(2), () => {}), () => { naming = undefined; });
  }, [isWanted]);
  return step;
}

/**
 * What someone is typing the name of: the shows that come with the site, and what AniList found.
 * AniList only knows whole words, so for "hai" it has no Haikyu. A show is there once, at the first season that fits.
 */
export const findByName = (typed: string, found: Anime[]): Anime[] =>
  oneEach(searched([...new Map([...famous.values(), ...found].map((one) => [one.id, one])).values()], typed, (one) => [one.title, ...namesOf(one.id)]), showOf, "earliest");
