"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type PastClub, type PastShow, wordsFor } from "../../../../lib/club";
import { Poster } from "../../../board/poster";
import { SiteNav } from "../../../site-nav";
import { Place } from "../../../village/place";
import { Take } from "../../[id]/take";
import { pageOf, posterOf } from "../../pick-show";
import { Sure } from "../../sure";
import { useChange } from "../../use-change";
import { Day } from "../../when";

function Show({ show: { show, mine, all, takes }, hasEnded }: { show: PastShow; hasEnded: boolean }) {
  return (
    <li>
      <Link href={pageOf(show)} className="art" aria-label={show.title}><Poster show={posterOf(show)} /></Link>
      <div>
        <h2 className="title">{show.says}</h2>
        {mine === null
          ? <p className="count">You didn’t grade it.{hasEnded && " Grade it and you’ll see what the others thought."}</p>
          : <p className="both">{all !== null && <span>Club <Place place={all} /></span>}<span>You <Place place={mine} /></span></p>}
        {takes.length > 0 && (
          <ul className="said">
            {takes.map(({ name, isMe, place, text }, i) => (
              <li key={i}>
                <p><strong>{isMe ? "You" : name}</strong>{!isMe && place !== null && <Place place={place} />}</p>
                <Take name={isMe ? "you" : name} text={text} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

/** What a club had: each show with the grades, and what was written about it. Nothing in it changes anymore. */
export function Past({ club: { id, name, at, hasEnded, shows } }: { club: PastClub }) {
  const router = useRouter();
  const { change, problem } = useChange();
  const drop = async () => {
    if ((await change({ do: "forget", club: id })) === null) router.push("/club");
  };
  const isManga = !!shows[0]?.show.isManga;
  return (
    <div className={`manga village club ${isManga ? "paper" : ""}`}>
      <SiteNav />
      <main>
        <Link className="all" href="/club" transitionTypes={["back"]}>All your clubs</Link>
        <p className="kicker">Your past {wordsFor(isManga).club}</p>
        <h1 data-long={name.length > 18 || undefined}>{name}</h1>
        <p className="lead">{hasEnded ? "It ended " : "You were in this club until "}<Day at={at} />.{!hasEnded && " Your own grades and reviews are still here."}</p>
        <ol className="past-shows">{shows.map((show) => <Show key={show.id} show={show} hasEnded={hasEnded} />)}</ol>
        <p className="problem" role="alert">{problem}</p>
        <Sure ask="This takes the club off your page and deletes what you wrote in it. Your grades stay in your rankings." yes="Delete it" onYes={() => void drop()}>Delete this from your past clubs</Sure>
      </main>
    </div>
  );
}
