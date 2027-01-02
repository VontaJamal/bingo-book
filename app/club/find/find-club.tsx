"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import { VILLAGE_AGE } from "../../../lib/age";
import { findHref, type PublicClub, publicHref } from "../../../lib/club";
import { Poster } from "../../board/poster";
import { PageSearch } from "../../browse/page-search";
import { useBusy } from "../../click-feedback";
import { SiteNav } from "../../site-nav";
import { useIsHere } from "../../use-is-here";
import "../../village/clubs.css";
import { posterOf } from "../pick-show";
import { When } from "../when";

/** How long someone stops typing before it looks, in ms. */
const PAUSE = 300;

/** The box for a show, a manga or a club's name. It looks while they type, and Enter works too, also before the page is ready. */
function ClubSearch({ typed: before }: { typed: string }) {
  const router = useRouter();
  const [typed, setTyped] = useState(before);
  const [isLooking, startLooking] = useTransition();
  useBusy(isLooking);
  /** What the page shows, or is on its way to. */
  const asked = useRef(before);

  const look = (next: string) => {
    if (next.trim() === asked.current) return;
    asked.current = next.trim();
    startLooking(() => router.replace(findHref(asked.current), { scroll: false }));
  };
  const latest = useRef(look);
  latest.current = look;
  useEffect(() => {
    const wait = setTimeout(() => latest.current(typed), PAUSE);
    return () => clearTimeout(wait);
  }, [typed]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    look(typed);
  };
  return (
    <search>
      <form action="/club/find" onSubmit={onSubmit}>
        <PageSearch label="What do you want to watch or read?" name="q" value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={80} placeholder="A show, a manga or a club’s name" autoComplete="off" spellCheck={false} enterKeyHint="search" />
      </form>
    </search>
  );
}

function Found({ club: { id, name, show, endsAt, members, most, hasAsked } }: { club: PublicClub }) {
  const isHere = useIsHere();
  return (
    <li className={show.isManga ? "ink" : undefined}>
      <Link href={publicHref(id)}>
        <span className="art"><Poster show={posterOf(show)} /></span>
        <span className="words">
          <span className="name">{name}</span>
          <span className="show">{show.says}</span>
          {show.isManga && <span className="about">Manga</span>}
          <span className="at">{isHere && new Date(endsAt) <= new Date() ? "Done with this one" : <>Finish by <When at={endsAt} /></>}</span>
          <span className="about">{members} of {most} people{members >= most && ", full"}</span>
          {hasAsked && <span className="about">You asked to join</span>}
        </span>
      </Link>
    </li>
  );
}

type Props = { who: "out" | "teen" | "unasked" } | { who: "ok"; typed: string; page: number; clubs: PublicClub[]; hasMore: boolean };

const WHY = {
  out: { says: `Sign in to see public clubs. They’re for people who are ${VILLAGE_AGE} or older.`, href: "/sign-in?to=/club/find", go: "Sign in" },
  teen: { says: `Public clubs are for people who are ${VILLAGE_AGE} or older. You can still be in a private club with people you know.`, href: "/club", go: "Go to your clubs" },
  unasked: { says: `Public clubs are for people who are ${VILLAGE_AGE} or older, and we don’t know when you were born yet. Say so on your profile, then come back.`, href: "/me", go: "Go to your profile" },
};

/** Finds a public club by what it's watching or reading. */
export function FindClub(props: Props) {
  return (
    <div className="manga village club">
      <SiteNav />
      <main className="find-club">
        <Link className="all" href="/club" transitionTypes={["back"]}>All your clubs</Link>
        <h1>Find a club</h1>
        {props.who !== "ok" ? (
          <>
            <p className="lead">{WHY[props.who].says}</p>
            <p className="sign"><Link className="go" href={WHY[props.who].href}>{WHY[props.who].go}</Link></p>
          </>
        ) : (
          <>
            <p className="lead">Look for the show or manga you want, then ask to join. The Club Kage says yes or no.</p>
            <ClubSearch typed={props.typed} />
            <p className="sr-only" role="status">{props.typed && `${props.clubs.length}${props.hasMore ? " or more" : ""} found`}</p>
            {props.clubs.length > 0 ? <ul className="clubs">{props.clubs.map((club) => <Found key={club.id} club={club} />)}</ul> : (
              <div className="none">
                <p className="lead">{props.typed ? `No public club for “${props.typed}” right now. Start one, and people can find yours.` : "Start a public club, and people can find it here by its show or manga."}</p>
                <p className="sign"><Link className="go" href="/club/new">Start a club</Link></p>
              </div>
            )}
            {(props.page > 1 || props.hasMore) && (
              <nav aria-label="Pages" className="do">
                {props.page > 1 && <Link className="go" href={findHref(props.typed, props.page - 1)}>Back</Link>}
                {props.hasMore && <Link className="go" href={findHref(props.typed, props.page + 1)}>More clubs</Link>}
              </nav>
            )}
          </>
        )}
      </main>
    </div>
  );
}
