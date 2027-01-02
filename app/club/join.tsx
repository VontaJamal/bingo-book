"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { inviteHref, sayLength, wordsFor } from "../../lib/club";
import type { Invite } from "../../lib/server/club";
import { changeProfile, useAccount } from "../account";
import { Poster } from "../board/poster";
import { Held, seenBy } from "../profile/switches";
import { SiteNav } from "../site-nav";
import { NameBox } from "./name-box";
import { posterOf, sayEpisodes } from "./pick-show";
import type { Standing } from "./standing";
import { useChange } from "./use-change";
import { When } from "./when";

type About = NonNullable<Invite["about"]>;

/** Asking is all someone can do with an invite. The one who runs the club decides. */
function Ask({ invite, club, standing }: { invite: string; club: About; standing: Standing }) {
  const { profile } = useAccount();
  const { change, isBusy, problem } = useChange();
  const [asksName] = useState(standing === "nameless");
  const [said, setSaid] = useState("");

  const ask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const me = new FormData(event.currentTarget).get("me");
    setSaid("");
    if (asksName && !profile && !(await changeProfile({ name: String(me).trim(), ...seenBy(false) }))) return setSaid("Your name didn’t save. Try again.");
    await change({ do: "ask", invite });
  };

  if (standing === "held") return <p className="lead"><Held /></p>;
  if (club.hasAsked) return <p className="lead" role="status">You asked to join. Once {club.host} says yes, the club is on your Clubs page.</p>;
  return (
    <form onSubmit={(event) => void ask(event)}>
      {asksName && <div className="boxes"><NameBox /></div>}
      <button type="submit" className="go" disabled={isBusy}>Ask to join</button>
      <p className="note">Only ask if you know {club.host}. Everyone in the club sees your name, your grades for its {wordsFor(club.show.isManga).many} and what you write about them. Only you see which {wordsFor(club.show.isManga).part} you’re on.</p>
      <p className="problem" role="alert">{said || problem}</p>
    </form>
  );
}

/** What an invite leads to. Without an account it doesn't say whose club it is. */
export function Join({ invite, found, standing }: { invite: string; found: Invite | null; standing: Standing }) {
  const club = found?.about;
  const words = wordsFor(!!found?.isManga);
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
              <div><dt>Members</dt><dd>{club.count}</dd></div>
            </dl>
            <Ask invite={invite} club={club} standing={standing} />
          </div>
        </main>
      ) : found ? (
        <main>
          <h1 data-long>You’re invited to {found.isManga ? "a" : "an"} {words.club}</h1>
          <p className="lead">Everyone {found.isManga ? "reads the same manga" : "watches the same show"}, then you see what the others thought. Sign in to see whose club it is and what they’re {words.doing}.</p>
          <p className="sign"><Link className="go" href={`/sign-in?to=${inviteHref(invite)}`}>Sign in</Link></p>
        </main>
      ) : (
        <main>
          <h1 data-long>This invite doesn’t work anymore</h1>
          <p className="lead">Links run out after a week. Ask whoever sent it for a new one.</p>
          <p className="sign"><Link className="go" href="/club">Go to your clubs</Link></p>
        </main>
      )}
    </div>
  );
}
