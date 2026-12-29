"use client";

import Link from "next/link";
import type { ClubStatus } from "../../lib/club";
import { SiteNav } from "../site-nav";
import { ClubCards } from "../village/clubs";

const Part = ({ id, title, clubs }: { id: string; title: string; clubs: ClubStatus[] }) => clubs.length > 0 && (
  <section aria-labelledby={id}>
    <h2 id={id}>{title}</h2>
    <ClubCards clubs={clubs} />
  </section>
);

/** All of someone's clubs in one place, the ones they run first. `clubs` is null without an account. */
export function AllClubs({ clubs }: { clubs: ClubStatus[] | null }) {
  const isNew = !clubs || clubs.length === 0;
  return (
    <div className="manga village club">
      <SiteNav />
      <main>
        <h1>{isNew ? "Anime clubs" : "Your anime clubs"}</h1>
        {isNew && <p className="lead">Watch the same show as your friends or family, then see what everyone thought. It’s private: people need your link, and you say yes to each one.</p>}
        <p className="sign">{clubs ? <Link className="go" href="/club/new">{isNew ? "Start a club" : "Start another club"}</Link> : <Link className="go" href="/sign-in?to=/club/new">Sign in to start one</Link>}</p>
        {clubs && <Part id="run" title={clubs.filter(({ isHost }) => isHost).length === 1 ? "The club you run" : "Clubs you run"} clubs={clubs.filter(({ isHost }) => isHost)} />}
        {clubs && <Part id="in" title="Clubs you’re in" clubs={clubs.filter(({ isHost }) => !isHost)} />}
      </main>
    </div>
  );
}
