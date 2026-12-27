import Link from "next/link";
import { useEffect, useState } from "react";
import saved from "../../data/studios.json";
import { fetchFavoriteStudios, fetchStudios, type Studio, type StudioCovers } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { Poster } from "../board/poster";
import { Sideways } from "../browse/sideways";
import { pagesOf } from "./pages-of";

const STUDIOS: StudioCovers[] = saved;
/** After this many pages, the studios are ones that hardly anyone knows. */
const LAST_PAGE = 8;

const isSaved = new Set(STUDIOS.map(({ name }) => name.toLowerCase()));

/** The studios after the well-known ones. */
const useOtherStudios = pagesOf(
  async (page, signal) => {
    const { studios, hasMore } = await fetchFavoriteStudios(page, signal);
    return { items: studios.filter(({ name }) => !isSaved.has(name.toLowerCase())), hasMore: hasMore && page < LAST_PAGE };
  },
  ({ name }) => name,
);

export const studioHref = (name: string): string => `/discover?studio=${encodeURIComponent(name)}`;

/** Studios with what they're known for. The ones behind this person's own shows come first, and more come while it's scrolled. */
export function Studios({ rankedShows }: { rankedShows: Show[] }) {
  const { items: others, hasMore, hasFailed, loadMore } = useOtherStudios("");
  if (STUDIOS.length === 0) return null;
  const count = ({ name }: { name: string }) => rankedShows.filter(({ studio }) => studio === name).length;
  return (
    <Sideways title="By animation studio" className="studios" onNearEnd={loadMore}>
      {[...[...STUDIOS].sort((a, b) => count(b) - count(a)), ...others].map(({ name, covers }) => (
        <Link key={name} href={studioHref(name)}>
          <span className="pair">
            {covers.map((cover) => <span key={cover}><Poster show={{ label: name, cover: { large: cover, extraLarge: cover } }} /></span>)}
          </span>
          <span className="name">{name}</span>
        </Link>
      ))}
      {hasMore && !hasFailed && Array.from({ length: 3 }, (_, i) => <span key={i} className="blank" aria-hidden="true" />)}
    </Sideways>
  );
}

/** Studios whose name matches a search. */
export function StudioMatches({ search }: { search: string }) {
  const [studios, setStudios] = useState<Studio[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    setStudios([]);
    // The anime that match are what people mostly want, so without an answer this stays quiet.
    fetchStudios(search, controller.signal).then(setStudios, () => {});
    return () => controller.abort();
  }, [search]);

  if (studios.length === 0) return null;
  return (
    <p className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xl font-semibold text-paper/75">
      {studios.length === 1 ? "Animation studio:" : "Animation studios:"}
      {studios.slice(0, 5).map(({ id, name }) => <Link key={id} href={studioHref(name)} className="text-paper underline underline-offset-4">{name}</Link>)}
    </p>
  );
}
