"use client";

import Link from "next/link";
import { type ClubStatus, findHref, type PastCard, pastHref } from "../../lib/club";
import { useAccount } from "../account";
import { Poster } from "../board/poster";
import { ByInto } from "../side";
import { SiteNav } from "../site-nav";
import { ClubCards } from "../village/clubs";
import { NoClub } from "./no-club";
import { posterOf } from "./pick-show";
import { Day } from "./when";

const Part = ({ id, title, clubs }: { id: string; title: string; clubs: ClubStatus[] }) => clubs.length > 0 && (
  <section aria-labelledby={id}>
    <h2 id={id}>{title}</h2>
    <ClubCards clubs={clubs} />
  </section>
);

/** The clubs that ended, and the ones they left. */
const Past = ({ past }: { past: PastCard[] }) => past.length > 0 && (
  <section aria-labelledby="past">
    <h2 id="past">Past clubs</h2>
    <ul className="history">
      {past.map(({ id, name, show, count, at, hasEnded }) => (
        <li key={id} className={show.isManga ? "ink" : undefined}>
          <Link href={pastHref(id)}>
            <span className="art"><Poster show={posterOf(show)} /></span>
            <span className="words">
              <span className="club-name">{name}</span>
              <span className="show">{show.says}{count > 1 && ` and ${count - 1} more`}</span>
              <span className="count">{hasEnded ? "Ended " : "You were in it until "}<Day at={at} /></span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

/** All of someone's clubs in one place, the ones they run first. `clubs` is null without an account. */
export function AllClubs({ clubs, past }: { clubs: ClubStatus[] | null; past: PastCard[] }) {
  const { isTeen } = useAccount();
  if (!clubs || (clubs.length === 0 && past.length === 0)) return <div className="manga village club"><SiteNav /><NoClub isSignedIn={clubs !== null} /></div>;
  const [run, joined] = [clubs.filter(({ isHost }) => isHost), clubs.filter(({ isHost }) => !isHost)];
  return (
    <div className="manga village club">
      <SiteNav />
      <main>
        <h1>Your clubs</h1>
        <p className="sign"><Link className="go" href="/club/new">{clubs.length > 0 ? <ByInto anime="Start another watch club" manga="Start another manga club" both="Start another club" /> : <ByInto anime="Start Watch Club" manga="Start Manga Club" both="Start a Club" />}</Link>{!isTeen && <Link className="all" href={findHref()}>Find a public club</Link>}</p>
        <Part id="run" title={run.length === 1 ? "The club you run" : "Clubs you run"} clubs={run} />
        <Part id="in" title="Clubs you’re in" clubs={joined} />
        <Past past={past} />
      </main>
    </div>
  );
}
