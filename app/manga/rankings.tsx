"use client";

import { Rankings } from "../board/board";
import { useMangaCollection } from "./collection";
import { Picker } from "./picker";

/** Someone's own four manga, and every grade under them. */
export function MangaRankings() {
  const collection = useMangaCollection();
  return <Rankings collection={collection} picker={(onArrive) => <Picker collection={collection} onArrive={onArrive} />} />;
}
