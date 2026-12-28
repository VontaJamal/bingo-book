import Link from "next/link";
import type { Board } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import type { ReactNode } from "react";
import type { Did } from "../../lib/saved-data";
import type { Show } from "../../lib/shows";
import { favoriteOf, nameOf } from "../../lib/shows";
import { print } from "../board/grade-mark";
import { Poster } from "../board/poster";
import { useIsHere } from "../use-is-here";

export interface Lately extends Pick<Did, "kind" | "show"> {
  id: string;
  at: string;
}

const MOST_NEWS = 6;

/** "today", "yesterday" or "Dec 3", by the clock of whoever is looking. */
function when(at: string): string {
  const day = (date: Date) => new Date(date).setHours(0, 0, 0, 0);
  const days = Math.round((day(new Date()) - day(new Date(at))) / 86_400_000);
  if (days <= 0) return "today";
  return days === 1 ? "yesterday" : new Date(at).toLocaleDateString("en", { month: "short", day: "numeric" });
}

/** The server has another clock, so the browser writes the day again. */
const Day = ({ at }: { at: string }) => <time key={String(useIsHere())} dateTime={at} suppressHydrationWarning>{when(at)}</time>;

const Mark = () => <span className="franchise">Franchise</span>;

function Cover({ href, label, cover, isFranchise = false, big = false }: { href: string; label: string; isFranchise?: boolean; cover: Show["cover"] | { large: string; extraLarge: string }; big?: boolean }) {
  return (
    <li>
      <Link href={href}>
        <span className="art"><Poster show={{ label, cover }} big={big} /></span>
        <span className="name">{label}{isFranchise && <> <Mark /></>}</span>
      </Link>
    </li>
  );
}

/** The page links back to the watch list only when it's the reader's own. */
const pageOf = (anime: Anime, isMine: boolean) => `/anime?id=${anime.id}${isMine ? "&from=watch" : ""}`;

/** Anime from a watch list. */
export const Covers = ({ anime, isMine = false }: { anime: Anime[]; isMine?: boolean }) => (
  <ul className="covers">
    {anime.map((one) => <Cover key={one.id} href={pageOf(one, isMine)} label={one.title} cover={{ large: one.cover, extraLarge: one.cover }} />)}
  </ul>
);

/** Shows from a board, by name. */
export function Shows({ names, shows, big = false }: { names: string[]; shows: Show[]; big?: boolean }) {
  const byName = new Map(shows.map((show) => [show.name, show]));
  return (
    <ul className={big ? "covers best" : "covers"}>
      {names.flatMap((name) => byName.get(name) ?? []).map((show) => <Cover key={show.name} {...show} big={big} />)}
    </ul>
  );
}

export const Rushmore = ({ shows, board }: { shows: Show[]; board: Board }) => <Shows names={board.four} shows={shows} big />;

/** The one anime they put above every other, and why. Whoever's page it is gets buttons under it. */
export function AllTimeFavorite({ favorite: { show, why }, children }: { favorite: NonNullable<ReturnType<typeof favoriteOf>>; children?: ReactNode }) {
  return (
    <div className="favorite">
      <Link href={show.href} className="art" tabIndex={-1} aria-hidden="true"><Poster show={show} big /></Link>
      <div>
        <h3 data-long={show.label.length > 26 || undefined}><Link href={show.href}>{show.label}</Link></h3>
        {show.isFranchise && <p><Mark /></p>}
        {why && <p className="why">{why}</p>}
        {children}
      </div>
    </div>
  );
}

/** What someone did lately: the last thing about each show, and only while it's still true. */
export function News({ lately, shows, board, watch, isMine = false }: { lately: Lately[]; shows: Show[]; board: Board; watch: Anime[]; isMine?: boolean }) {
  const byName = new Map(shows.map((show) => [show.name, show]));
  const wanted = new Map(watch.map((anime) => [nameOf(anime.id), anime]));
  const news = [...new Map([...lately].reverse().map((one) => [one.show, one])).values()]
    .sort((a, b) => Number(b.id) - Number(a.id))
    .flatMap(({ id, kind, show, at }) => {
      if (kind === "watch" || kind === "started") {
        const anime = wanted.get(show);
        return anime ? [{ id, at, label: anime.title, isFranchise: false, href: pageOf(anime, isMine), text: kind === "started" ? "Started watching" : "Put on the watch list" }] : [];
      }
      const on = byName.get(show);
      if (!on) return [];
      const grade = board.grades[show];
      const isFavorite = kind === "favorite" && board.favorite?.name === show;
      const text = isFavorite ? "Picked as all-time favorite" : board.four.includes(show) ? "Put on Mt. Rushmore" : grade ? `Graded ${print(grade)}` : "Marked as seen";
      return [{ id, at, label: on.label, isFranchise: on.isFranchise, href: on.href, text }];
    })
    .slice(0, MOST_NEWS);

  if (news.length === 0) return null;
  return (
    <section aria-labelledby="lately">
      <h2 id="lately">Lately</h2>
      <ul className="news">
        {news.map(({ id, href, label, isFranchise, text, at }) => (
          <li key={id}><Link href={href}>{label}</Link>{isFranchise && <Mark />}<span>{text}</span><Day at={at} /></li>
        ))}
      </ul>
    </section>
  );
}
