"use client";

import Link from "next/link";
import { clubHref, type PastRound, wordsFor } from "../../../../lib/club";
import { Poster } from "../../../board/poster";
import { SiteNav } from "../../../site-nav";
import { Place } from "../../../village/place";
import { posterOf } from "../../pick-show";
import { Day } from "../../when";

/** Every show the club is done with. Each one opens its grades and what everyone thought. */
export function History({ id, name, isManga, rounds }: { id: string; name: string; isManga: boolean; rounds: PastRound[] }) {
  const words = wordsFor(isManga);
  return (
    <div className={`manga village club ${isManga ? "paper" : ""}`}>
      <SiteNav />
      <main>
        <Link className="all" href={clubHref(id)} transitionTypes={["back"]}>Back to {name}</Link>
        <h1 data-long>Everything you’ve {words.done}</h1>
        <p className="lead">{rounds.length === 0 ? `${isManga ? "Manga" : "Shows"} go here once the club moves on to the next one.` : `${rounds.length} ${rounds.length === 1 ? words.one : words.many} so far. Open one for its grades and what everyone thought.`}</p>
        <ol className="history">
          {rounds.map(({ id: round, show, endsAt, graded, mine, all }) => (
            <li key={round}>
              <Link href={`${clubHref(id)}?round=${round}`}>
                <span className="art"><Poster show={posterOf(show)} /></span>
                <span className="words">
                  <span className="name">{show.says}</span>
                  <span className="count"><Day at={endsAt} /></span>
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
