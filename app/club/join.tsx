"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { type ClubRequest, clubHref, inviteHref, sayLength } from "../../lib/club";
import type { Invite } from "../../lib/server/club";
import { changeProfile, useAccount } from "../account";
import { Poster } from "../board/poster";
import { SiteNav } from "../site-nav";
import { myZone } from "./meeting-boxes";
import { NameBox } from "./name-box";
import { posterOf, sayEpisodes } from "./pick-show";
import { useChange } from "./use-change";
import { When } from "./when";

/** What the club is watching and when they meet, and the way in. An open club doesn't need an `invite`. */
export function Join({ invite, club, isIn, hasName }: { invite: string | null; club: Omit<Invite, "isMember"> | null; isIn: boolean; hasName: boolean }) {
  const router = useRouter();
  const { profile } = useAccount();
  const { change, isBusy, problem } = useChange();
  const [asksName] = useState(!hasName);
  const [said, setSaid] = useState("");

  const join = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const me = new FormData(event.currentTarget).get("me");
    setSaid("");
    if (asksName && !profile && !(await changeProfile({ name: String(me).trim() }))) return setSaid("Your name didn’t save. Try again.");
    const zone = myZone();
    const ask: ClubRequest | null = invite ? { do: "join", invite, zone } : club && { do: "enter", club: club.id, zone };
    const id = ask && (await change(ask));
    if (id) router.push(clubHref(id));
  };

  return (
    <div className="manga village club">
      <SiteNav />
      {club ? (
        <main className="round">
          <div className="cover art"><Poster show={posterOf(club.show)} big /></div>
          <div className="words">
            <p className="kicker">{invite ? `${club.host} invited you to` : `An open club, run by ${club.host}`}</p>
            <h1 data-long={club.name.length > 18 || undefined}>{club.name}</h1>
            <p className="lead">Everyone watches the same show, then you get on a video call and talk about it.</p>
            <dl>
              <div><dt>Watching</dt><dd>{[club.show.title, sayEpisodes(club.show.episodes)].filter(Boolean).join(", ")}</dd></div>
              <div><dt>Meeting</dt><dd><When at={club.meetsAt} isMine /></dd></div>
              <div><dt>Pace</dt><dd>{sayLength(club.days)} for each show</dd></div>
              <div><dt>People</dt><dd>{club.count} of {club.most}</dd></div>
            </dl>
            {club.count >= club.most ? (
              <p className="lead">This club is full right now.</p>
            ) : isIn ? (
              <form onSubmit={(event) => void join(event)}>
                {asksName && <div className="boxes"><NameBox /></div>}
                <button type="submit" className="go" disabled={isBusy}>Join the club</button>
                <p className="small">The club sees your name, your time zone, and what you grade its shows. The episode you’re on stays private.</p>
              </form>
            ) : (
              <p className="sign"><Link className="go" href={`/sign-in?to=${invite ? inviteHref(invite) : clubHref(club.id)}`}>Sign in to join</Link></p>
            )}
            <p className="problem" role="alert">{said || problem}</p>
          </div>
        </main>
      ) : (
        <main>
          <h1 data-long>This invite doesn’t work anymore</h1>
          <p className="lead">Ask your friend for a new link.</p>
          <p className="sign"><Link className="go" href="/village">Go to the Village</Link></p>
        </main>
      )}
    </div>
  );
}
