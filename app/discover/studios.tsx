import Link from "next/link";
import { useEffect, useState } from "react";
import saved from "../../data/studios.json";
import { fetchStudios, type Studio } from "../../lib/catalog";
import type { Show } from "../../lib/shows";
import { Poster } from "../board/poster";

const STUDIOS: { name: string; covers: string[] }[] = saved;

export const studioHref = (name: string): string => `/discover?studio=${encodeURIComponent(name)}`;

/** Well-known studios with what they're known for. The ones behind this person's own shows come first. */
export function Studios({ rankedShows }: { rankedShows: Show[] }) {
  if (STUDIOS.length === 0) return null;
  const count = ({ name }: { name: string }) => rankedShows.filter(({ studio }) => studio === name).length;
  return (
    <section className="mt-7">
      <h2 className="text-2xl leading-tight font-bold">By animation studio</h2>
      <div className="studios sideways">
        {[...STUDIOS].sort((a, b) => count(b) - count(a)).map(({ name, covers }) => (
          <Link key={name} href={studioHref(name)}>
            <span className="pair">
              {covers.map((cover) => <span key={cover}><Poster show={{ label: name, cover: { large: cover, extraLarge: cover } }} /></span>)}
            </span>
            <span className="name">{name}</span>
          </Link>
        ))}
      </div>
    </section>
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
