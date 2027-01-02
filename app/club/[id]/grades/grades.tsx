"use client";

import Link from "next/link";
import { type ClubPage, clubHref, clubPlace, gradesHref, historyHref, wordsFor } from "../../../../lib/club";
import { Poster } from "../../../board/poster";
import { SiteNav } from "../../../site-nav";
import { Place } from "../../../village/place";
import { posterOf } from "../../pick-show";
import { Rounds } from "../rounds";
import { useMine, useReveal } from "../use-live";
import { Watching } from "../watching";

const MOST_SHOWN = 6;

/** Everyone's grade for one show, the best first, and the club's own grade out of all of them. It stays shut until someone has graded it too. */
export function Grades({ club }: { club: ClubPage }) {
  const { round: { show, endsAt }, others } = club;
  const { live, place: mine } = useMine(show);
  useReveal(club);
  const members = club.members.map(live);
  const graded = members.flatMap((member) => (member.place === null ? [] : [{ ...member, place: member.place }])).sort((a, b) => a.place - b.place);
  const count = members.filter(({ hasGrade }) => hasGrade).length;
  const waiting = members.filter(({ hasGrade }) => !hasGrade);
  const all = clubPlace(graded.map(({ place }) => place));

  return (
    <div className={`manga village club ${club.isManga ? "paper" : ""}`}>
      <SiteNav />
      <main>
        <Link className="all" href={club.isLatest ? clubHref(club.id) : `${clubHref(club.id)}?round=${club.round.id}`} transitionTypes={["back"]}>Back to {club.name}</Link>
        <div className="round grades">
          <span className="cover art"><Poster show={posterOf(show)} big /></span>
          <div className="words">
            <p className="kicker">The club’s grades for</p>
            <h1 data-long={show.says.length > 18 || undefined}>{show.says}</h1>
            {mine === null ? (
              <p className="lead">{count > 0 && `${count} of ${members.length} graded it. `}You’ll see everyone’s grades once you’ve given yours.</p>
            ) : (
              <>
                {all !== null && graded.length > 1 && <p className="together">The club gives it <Place place={all} /><span className="count">{graded.length} grades so far</span></p>}
                <ol>
                  {graded.map(({ handle, name, isMe, place }) => (
                    <li key={handle}>
                      <Place place={place} />
                      <span className="who"><span className="name">{name}</span>{isMe && <span className="me-mark">You</span>}</span>
                    </li>
                  ))}
                </ol>
                {waiting.length > 0 && <p className="note">Still to grade it: {waiting.map(({ name }) => name).join(", ")}</p>}
              </>
            )}
            {/* Always here, so a grade can still be undone. */}
            <Watching show={show} endsAt={endsAt} hasGraded={club.hasGraded} saysGrade={false} />
          </div>
        </div>
        {others.length > 0 && <Rounds title={`Grades for other ${wordsFor(club.isManga).many}`} rounds={others.slice(0, MOST_SHOWN)} hrefOf={(id) => gradesHref(club.id, id)} all={historyHref(club.id)} />}
      </main>
    </div>
  );
}
