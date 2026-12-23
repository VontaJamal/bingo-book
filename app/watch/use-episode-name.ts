import { useEffect, useState } from "react";
import { type EpisodeNames, fetchNames, pageOf } from "../../lib/episode-names";
import type { Episodes } from "../../lib/watching";

/** The pages of names there's been an answer about. */
const known = new Map<string, EpisodeNames>();

/** What an episode is called. The counter works without it, so there's nothing to say when it doesn't load. */
export function useEpisodeName(episode: number, episodes: Episodes | undefined): string | undefined {
  const [, setAnswers] = useState(0);
  const malId = episodes?.malId;
  const page = pageOf(episode);
  const key = `${malId}:${page}`;
  const isMissing = Boolean(malId) && episode > 0 && !known.has(key);
  useEffect(() => {
    if (!isMissing || !malId) return;
    let isHere = true;
    // Tapping past a page of a long show doesn't have to ask for it.
    const timer = setTimeout(() => {
      fetchNames(malId, page).then((names) => {
        known.set(key, names);
        if (isHere) setAnswers((n) => n + 1);
      }, () => {});
    }, 150);
    return () => { isHere = false; clearTimeout(timer); };
  }, [isMissing, malId, page, key]);
  return known.get(key)?.get(episode) ?? episodes?.names?.get(episode);
}
