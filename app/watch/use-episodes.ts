import { useEffect, useState } from "react";
import { fetchEpisodes, whenFree } from "../../lib/catalog";
import type { Episodes } from "../../lib/watching";

/** What there's been an answer about, so coming back to the page has it right away. */
const known = new Map<number, Episodes>();

/** How many episodes each show has, and when it comes out. Shows work without it, so there's nothing to say when it doesn't load. */
export function useEpisodes(ids: number[]): (id: number) => Episodes | undefined {
  const [, setAnswers] = useState(0);
  const missing = JSON.stringify(ids.filter((id) => !known.has(id)).slice(0, 50));
  useEffect(() => {
    if (missing === "[]") return;
    const controller = new AbortController();
    const { signal } = controller;
    const asked = JSON.parse(missing) as number[];
    whenFree(() => fetchEpisodes(asked, signal), signal).then((found) => {
      for (const id of asked) known.set(id, found.get(id) ?? { total: null, next: null, coming: null });
      setAnswers((n) => n + 1); // With more than 50, this also asks for the rest.
    }, () => {});
    return () => controller.abort();
  }, [missing]);
  return (id) => known.get(id);
}
