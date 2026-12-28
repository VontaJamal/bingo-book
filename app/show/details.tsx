import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { type Board, byRank, type ShowFacts } from "../../lib/board";
import type { Show } from "../../lib/shows";
import type { Stream } from "../../lib/streaming";
import { Poster } from "../board/poster";
import { studioHref } from "../discover/studios";
import { LatestNews } from "../news/latest-news";
import { WhoLikes } from "../village/who-likes";
import { ShowLink } from "../show-link";
import { SiteNav } from "../site-nav";
import type { SeasonedShow } from "../../lib/seasons";
import type { Way } from "../../lib/way-back";
import { BackLink, PageName } from "../way-back";
import { Seasons } from "./seasons";
import { useMore } from "./use-more";
import { WhereToWatch } from "./where-to-watch";

interface Props {
  /** Its catalog id. A franchise has none. */
  id: number | null;
  label: string;
  cover: { large: string; extraLarge: string } | null;
  facts: ShowFacts | null;
  synopsis: string | null;
  /** Where to watch it. Undefined while that's on its way, and null when there's nothing to say. */
  streams: Stream[] | null | undefined;
  note?: string | null;
  isFranchise?: boolean;
  /** The show it's a season of. */
  seasoned?: SeasonedShow | undefined;
  /** Another season was picked and is on its way. */
  isBusy?: boolean;
  shows: Show[];
  board: Board;
  /** The show this page is about, or the one that led here, so the way back is one click. */
  from?: string | undefined;
  /** Where the way back goes for someone who opened this page directly. */
  back?: Way | undefined;
  /** What you can do with it, under the title. */
  children: ReactNode;
  foot?: ReactNode;
  /** The page was already open, with its cover and shapes in these places, so nothing slides in. */
  isLate?: boolean;
}

const NONE: ShowFacts["related"] = [];

/** One anime's page, whether it's on the board or not. */
export function Details({ id, label, cover, facts, synopsis, streams, note, isFranchise = false, seasoned, isBusy = false, shows, board, from, back, children, foot, isLate }: Props) {
  const line = isFranchise
    ? ["Franchise"]
    : [facts?.year, facts?.format, facts?.episodes && facts.episodes > 1 && `${facts.episodes} episodes`].filter(Boolean);
  const rank = byRank(board);
  const alsoMade = shows
    .filter((other) => facts?.studio && other.studio === facts.studio && other.label !== label)
    .sort((a, b) => rank.indexOf(a.name) - rank.indexOf(b.name))
    .slice(0, 2);
  // The rankings open at this show, so nobody loses their place.
  const ranked = shows.find((show) => show.label === label && rank.includes(show.name));
  // A franchise's cover belongs to one of its films, which has a page of its own.
  const pages = new Map(shows.filter((show) => show.id !== null && show.href.startsWith("/show/")).map((show) => [show.id, show.href]));

  const pageOf = (id: number) => pages.get(id) ?? `/anime?id=${id}${from ? `&from=${encodeURIComponent(from)}` : ""}`;
  const { place, more, isLooking } = useMore(id, facts?.related ?? NONE, seasoned);

  return (
    <>
    <PageName name={label} />
    <SiteNav />
    <main className="manga show" data-late={isLate || undefined} aria-busy={isBusy || undefined}>
      <div className="banner" data-plain={!facts?.banner || undefined} style={facts?.banner ? { backgroundImage: `url(${JSON.stringify(facts.banner)})` } : undefined} />
      <BackLink className="back" otherwise={back ?? { href: ranked ? `/rankings#${encodeURIComponent(ranked.name)}` : "/rankings", label: "your rankings" }} />

      <header>
        <div className="cover art"><Poster show={{ label, cover }} big /></div>
        <div className="words">
          <h1 data-long={label.length > 26 || undefined}>{label}</h1>
          {seasoned && id !== null && <Seasons show={seasoned} id={id} hrefOf={pageOf} />}
          {/* Its line is there for every season when one of them has a name, so nothing moves on the way from one to the next. */}
          {seasoned?.seasons.some(({ subtitle }) => subtitle) && <p className="subtitle">{seasoned.seasons.find((season) => season.id === id)?.subtitle}</p>}
          {line.length > 0 && <p className="facts">{line.join("  ·  ")}</p>}
          {facts && facts.genres.length > 0 && <p className="genres">{facts.genres.join(", ")}</p>}
          {facts?.studio && (
            <p className="studio">
              Animation studio: <Link href={studioHref(facts.studio)}><strong>{facts.studio}</strong></Link>
              {alsoMade.length > 0 && (
                <>, also behind {alsoMade.map((other, i) => <Fragment key={other.name}>{i > 0 && " and "}<ShowLink show={other} /></Fragment>)}</>
              )}
            </p>
          )}
          <WhereToWatch id={id} streams={streams} />
          {children}
        </div>
      </header>

      {(note || synopsis) && (
        <section className="body" aria-label="About">
          {note && <p className="note">{note}</p>}
          {synopsis && <p>{synopsis}</p>}
        </section>
      )}

      <WhoLikes ids={id === null ? facts?.related.map((one) => one.id) ?? [] : [id]} />
      <LatestNews id={id} label={label} />

      <div ref={place}>
        {more.length > 0 && (
          <section className="related" aria-labelledby="related">
            <h2 id="related">{isFranchise ? "All of it counts" : "More of it"}</h2>
            <ul aria-busy={isLooking || undefined}>
              {/* The rest of the franchise goes between these, so they wait for it instead of moving. */}
              {isLooking ? more.map(({ id }) => (
                <li key={`blank ${id}`} aria-hidden="true">
                  <span className="art"><span className="poster blank" /></span>
                  <span className="name"><span className="blank line" /></span>
                  <span className="when"><span className="blank line" /></span>
                </li>
              )) : more.map(({ id, title, year, format, cover: art }) => (
                <li key={id}>
                  <Link href={pageOf(id)}>
                    <span className="art"><Poster show={{ label: title, cover: { large: art, extraLarge: art } }} /></span>
                    <span className="name">{title}</span>
                    <span className="when">{[year, format].filter(Boolean).join(", ")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      {foot}
      <footer><Link className="quiet" href="/credits">Credits</Link></footer>
    </main>
    </>
  );
}
