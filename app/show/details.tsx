import { createTimeline, stagger } from "animejs";
import Link from "next/link";
import { Fragment, type ReactNode, useEffect, useRef } from "react";
import { type Board, byRank, type ShowFacts } from "../../lib/board";
import type { Show } from "../../lib/shows";
import { calm } from "../board/calm";
import { Poster } from "../board/poster";
import { studioHref } from "../discover/studios";
import { ShowLink } from "../show-link";
import { SiteNav } from "../site-nav";

interface Props {
  label: string;
  cover: { large: string; extraLarge: string } | null;
  facts: ShowFacts | null;
  synopsis: string | null;
  note?: string | null;
  isFranchise?: boolean;
  shows: Show[];
  board: Board;
  /** The show this page is about, or the one that led here, so the way back is one click. */
  from?: string | undefined;
  back?: Pick<Show, "href" | "label"> | undefined;
  /** What you can do with it, under the title. */
  children: ReactNode;
  foot?: ReactNode;
}

/** One anime's page, whether it's on the board or not. */
export function Details({ label, cover, facts, synopsis, note, isFranchise = false, shows, board, from, back, children, foot }: Props) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!root.current || calm()) return;
    const at = (selector: string) => root.current?.querySelectorAll(selector) ?? [];
    const timeline = createTimeline({ defaults: { ease: "outExpo" } })
      .add(at(".cover"), { translateX: [-140, 0], opacity: [0, 1], duration: 620 }, 0)
      .add(at("h1"), { translateX: [90, 0], opacity: [0, 1], duration: 620 }, 90);
    const others = at(".related li");
    if (others.length > 0) timeline.add(others, { translateY: [40, 0], opacity: [0, 1], delay: stagger(45), duration: 520 }, 260);
  }, []);

  const line = isFranchise
    ? ["The whole franchise"]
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

  return (
    <>
    <SiteNav />
    <main ref={root} className="manga show">
      <div className="banner" data-plain={!facts?.banner || undefined} style={facts?.banner ? { backgroundImage: `url(${JSON.stringify(facts.banner)})` } : undefined} />
      <Link className="back" transitionTypes={["back"]} href={back?.href ?? (ranked ? `/#${encodeURIComponent(ranked.name)}` : "/")}>Back to {back?.label ?? "the rankings"}</Link>

      <header>
        <div className="cover art"><Poster show={{ label, cover }} big /></div>
        <div className="words">
          <h1 data-long={label.length > 26 || undefined}>{label}</h1>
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
          {children}
        </div>
      </header>

      {(note || synopsis) && (
        <section className="body" aria-label="About">
          {note && <p className="note">{note}</p>}
          {synopsis && <p>{synopsis}</p>}
        </section>
      )}

      {facts && facts.related.length > 0 && (
        <section className="related" aria-labelledby="related">
          <h2 id="related">{isFranchise ? "All of it counts" : "More of it"}</h2>
          <ul>
            {facts.related.map(({ id, title, year, format, cover: art }) => (
              <li key={id}>
                <Link href={pages.get(id) ?? `/anime?id=${id}${from ? `&from=${from}` : ""}`}>
                  <span className="art"><Poster show={{ label: title, cover: { large: art, extraLarge: art } }} /></span>
                  <span className="name">{title}</span>
                  <span className="when">{[year, format].filter(Boolean).join(", ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {foot}
    </main>
    </>
  );
}
