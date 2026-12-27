"use client";

import Link from "next/link";
import { type ClubPage, clubHref, clubPlace, gradesHref, historyHref } from "../../../../lib/club";
import { profileHref } from "../../../../lib/site";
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
  const { round: { show, meetsAt }, others } = club;
  const { live, place: mine } = useMine(show);
  useReveal(club);
  const members = club.members.map(live);
  const graded = members.flatMap((member) => (member.place === null ? [] : [{ ...member, place: member.place }])).sort((a, b) => a.place - b.place);
  const count = members.filter(({ hasGrade }) => hasGrade).length;
  const waiting = members.filter(({ hasGrade }) => !hasGrade);
  const all = clubPlace(graded.map(({ place }) => place));

  return (
    <div className="manga village club">
      <SiteNav />
      <main>
        <Link className="all" href={club.isLatest ? clubHref(club.id) : `${clubHref(club.id)}?round=${club.round.id}`} transitionTypes={["back"]}>Back to {club.name}</Link>
        <div className="round grades">
          <span className="cover art"><Poster show={posterOf(show)} big /></span>
          <div className="words">
            <p className="kicker">The club’s grades for</p>
            <h1 data-long={show.title.length > 18 || undefined}>{show.title}</h1>
            {mine === null ? (
              <p className="lead">{count > 0 && `${count} of ${members.length} graded it. `}You’ll see everyone’s grades once you’ve given yours.</p>
            ) : (
              <>
                {all !== null && graded.length > 1 && <p className="together">Together that’s <Place place={all} /></p>}
                <ol>
                  {graded.map(({ handle, name, isPrivate, isMe, place }) => (
                    <li key={handle}>
                      <Place place={place} />
                      <span className="who">{isPrivate ? <span className="name">{name}</span> : <Link className="name" href={profileHref(handle)}>{name}</Link>}{isMe && <span className="me-mark">You</span>}</span>
                    </li>
                  ))}
                </ol>
                {waiting.length > 0 && <p className="small">Still to grade it: {waiting.map(({ name }) => name).join(", ")}</p>}
              </>
            )}
            {/* Always here, so a grade can still be undone. */}
            <Watching show={show} meetsAt={meetsAt} saysGrade={false} />
          </div>
        </div>
        {others.length > 0 && <Rounds title="Grades for other shows" rounds={others.slice(0, MOST_SHOWN)} hrefOf={(id) => gradesHref(club.id, id)} all={historyHref(club.id)} />}
      </main>
    </div>
  );
}
