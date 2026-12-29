"use client";

import Link from "next/link";
import type { ClubStatus } from "../../lib/club";
import { SiteNav } from "../site-nav";
import { ClubCards } from "../village/clubs";
import { Flip } from "./flip";

const Part = ({ id, title, clubs }: { id: string; title: string; clubs: ClubStatus[] }) => clubs.length > 0 && (
  <section aria-labelledby={id}>
    <h2 id={id}>{title}</h2>
    <ClubCards clubs={clubs} />
  </section>
);

/** All of someone's clubs in one place, the ones they run first. `clubs` is null without an account. */
export function AllClubs({ clubs }: { clubs: ClubStatus[] | null }) {
  if (!clubs?.length) return <div className="manga village club"><SiteNav /><Flip isSignedIn={clubs !== null} /></div>;
  const [run, joined] = [clubs.filter(({ isHost }) => isHost), clubs.filter(({ isHost }) => !isHost)];
  return (
    <div className="manga village club">
      <SiteNav />
      <main>
        <h1>Your anime clubs</h1>
        <p className="sign"><Link className="go" href="/club/new">Start another club</Link></p>
        <Part id="run" title={run.length === 1 ? "The club you run" : "Clubs you run"} clubs={run} />
        <Part id="in" title="Clubs you’re in" clubs={joined} />
      </main>
    </div>
  );
}
