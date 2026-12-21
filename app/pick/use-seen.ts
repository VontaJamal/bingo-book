import { useEffect, useState } from "react";
import type { Anime } from "../../lib/catalog";

const KEY = "seen-anime";

function read(): Anime[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? (saved as Anime[]) : [];
  } catch {
    return [];
  }
}

/** The shows someone has picked. Kept in the browser until there are accounts. */
export function useSeen() {
  const [seen, setSeen] = useState<ReadonlyMap<number, Anime>>(new Map());

  // After mount, because the page is built without a browser to read from.
  useEffect(() => setSeen(new Map(read().map((a) => [a.id, a]))), []);

  const save = (next: Map<number, Anime>) => {
    setSeen(next);
    try {
      localStorage.setItem(KEY, JSON.stringify([...next.values()]));
    } catch {
      // Private windows can refuse storage. The picks still work until it closes.
    }
  };

  const setAll = (list: Anime[], picked: boolean) => {
    const next = new Map(seen);
    for (const anime of list) {
      if (picked) next.set(anime.id, anime);
      else next.delete(anime.id);
    }
    save(next);
  };

  return { seen, setAll, toggle: (anime: Anime) => setAll([anime], !seen.has(anime.id)) };
}
