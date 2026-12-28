"use client";

import Link from "next/link";
import { clubHref, type PastRound } from "../../../../lib/club";
import { Poster } from "../../../board/poster";
import { SiteNav } from "../../../site-nav";
import { useIsHere } from "../../../use-is-here";
import { Place } from "../../../village/place";
import { posterOf } from "../../pick-show";

const sayDay = (at: string) => new Date(at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/** Every show the club is done with. Each one opens its grades and what everyone thought. */
export function History({ id, name, rounds }: { id: string; name: string; rounds: PastRound[] }) {
  const isHere = useIsHere();
  return (
    <div className="manga village club">
      <SiteNav />
      <main>
        <Link className="all" href={clubHref(id)} transitionTypes={["back"]}>Back to {name}</Link>
        <h1 data-long>Everything you’ve watched</h1>
        <p className="lead">{rounds.length === 0 ? "Shows go here once the club moves on to the next one." : `${rounds.length === 1 ? "1 show" : `${rounds.length} shows`} so far. Open one for its grades and what everyone thought.`}</p>
        <ol className="history">
          {rounds.map(({ id: round, show, endsAt, graded, mine, all }) => (
            <li key={round}>
              <Link href={`${clubHref(id)}?round=${round}`}>
                <span className="art"><Poster show={posterOf(show)} /></span>
                <span className="words">
                  <span className="name">{show.title}</span>
                  <time className="count" dateTime={endsAt}>{isHere ? sayDay(endsAt) : "\u00a0"}</time>
                  {all !== null && mine !== null ? (
                    <span className="both"><span>Club <Place place={all} /></span><span>You <Place place={mine} /></span></span>
                  ) : (
                    <span className="count">{graded > 0 ? "Grade it to see the club’s grade" : "No grades yet"}</span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
