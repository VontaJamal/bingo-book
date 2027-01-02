"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { type ClubRequest, findHref, sayLength, wordsFor } from "../../lib/club";
import type { Invite } from "../../lib/server/club";
import { changeProfile, useAccount } from "../account";
import { Poster } from "../board/poster";
import { Held, seenBy } from "../profile/switches";
import { SiteNav } from "../site-nav";
import { NameBox } from "./name-box";
import { posterOf, sayEpisodes } from "./pick-show";
import { ReportButton } from "./report-button";
import type { Standing } from "./standing";
import { useChange } from "./use-change";
import { When } from "./when";

type About = NonNullable<Invite["about"]>;

/** Asking is all someone can do, with an invite or in a public club. The one who runs the club decides. */
function Ask({ how, club, standing }: { how: ClubRequest; club: About; standing: Standing }) {
  const { profile } = useAccount();
  const { change, isBusy, problem } = useChange();
  const [asksName] = useState(standing === "nameless");
  const [said, setSaid] = useState("");

  const ask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const me = new FormData(event.currentTarget).get("me");
    setSaid("");
    if (asksName && !profile && !(await changeProfile({ name: String(me).trim(), ...seenBy(false) }))) return setSaid("Your name didn’t save. Try again.");
    await change(how);
  };

  if (standing === "held") return <p className="lead"><Held /></p>;
  if (club.hasAsked) return <p className="lead" role="status">You asked to join. Once {club.host} says yes, the club is on your Clubs page.</p>;
  const words = wordsFor(club.show.isManga);
  if (club.most !== null && club.count >= club.most) return <p className="lead">This club is full right now. <Link className="all" href={findHref()}>Find another one</Link></p>;
  return (
    <form onSubmit={(event) => void ask(event)}>
      {asksName && <div className="boxes"><NameBox /></div>}
      <button type="submit" className="go" disabled={isBusy}>Ask to join</button>
      <p className="note">{club.most === null ? `Only ask if you know ${club.host}.` : `${club.host} says yes or no. You may not know the people in a public club, so don’t share anything private.`} Everyone in the club sees your name, your grades for its {words.many} and what you write about them. Only you see which {words.part} you’re on.</p>
      <p className="problem" role="alert">{said || problem}</p>
    </form>
  );
}

/** What an invite or a public club leads to. Without an account it doesn't say whose club it is. `here` is this page's address, and `how` is what asking to join sends. */
export function Join({ here, how, found, standing }: { here: string; how: ClubRequest; found: Invite | null; standing: Standing }) {
  const club = found?.about;
  const words = wordsFor(!!found?.isManga);
  const isPublic = how.do === "ask publicly";
  return (
    <div className={`manga village club ${found?.isManga ? "paper" : ""}`}>
      <SiteNav />
      {club ? (
        <main className="round">
          <div className="cover art"><Poster show={posterOf(club.show)} big /></div>
          <div className="words">
            <p className="kicker">{found.isManga ? "A" : "An"} {words.club}. {club.host} is the Club Kage.</p>
            <h1 data-long={club.name.length > 18 || undefined}>{club.name}</h1>
            <p className="lead">Everyone {found.isManga ? "reads the same manga" : "watches the same show"}, then you see what the others thought.</p>
            <dl>
              <div><dt>{found.isManga ? "Reading" : "Watching"}</dt><dd>{[club.show.says, club.show.upTo === null && sayEpisodes(club.show.episodes, found.isManga)].filter(Boolean).join(", ")}</dd></div>
              <div><dt>Finish by</dt><dd><When at={club.endsAt} /></dd></div>
              <div><dt>Pace</dt><dd>{sayLength(club.days)} for each {words.one}</dd></div>
              <div><dt>Members</dt><dd>{club.count}{club.most !== null && ` of ${club.most}`}</dd></div>
            </dl>
            <Ask how={how} club={club} standing={standing} />
            {how.do === "ask publicly" && standing !== "held" && <ReportButton club={how.club} what={{ kind: "club" }} says="Report this club" isSaid />}
          </div>
        </main>
      ) : found?.tooYoung ? (
        <main>
          <h1 data-long>This club is 18 and up</h1>
          <p className="lead">{found.tooYoung === "teen" ? "You can still be in a private club with people you know." : "We don’t know when you were born yet. Say so on your profile, then come back."}</p>
          <p className="sign">{found.tooYoung === "teen" ? <Link className="go" href="/club">Go to your clubs</Link> : <Link className="go" href="/me">Go to your profile</Link>}</p>
        </main>
      ) : found ? (
        <main>
          <h1 data-long>{isPublic ? `Join a public ${words.club}` : `You’re invited to ${found.isManga ? "a" : "an"} ${words.club}`}</h1>
          <p className="lead">Everyone {found.isManga ? "reads the same manga" : "watches the same show"}, then you see what the others thought. Sign in to see whose club it is and what they’re {words.doing}.</p>
          <p className="sign"><Link className="go" href={`/sign-in?to=${here}`}>Sign in</Link></p>
        </main>
      ) : (
        <main>
          <h1 data-long>{isPublic ? "This club isn’t public anymore" : "This invite doesn’t work anymore"}</h1>
          <p className="lead">{isPublic ? "It ended, or the Club Kage made it private." : "Links run out after a week. Ask whoever sent it for a new one."}</p>
          <p className="sign">{isPublic ? <Link className="go" href={findHref()}>Find another club</Link> : <Link className="go" href="/club">Go to your clubs</Link>}</p>
        </main>
      )}
    </div>
  );
}
