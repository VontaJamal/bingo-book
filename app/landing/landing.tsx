"use client";

import { animate, spring } from "animejs";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Anime } from "../../lib/catalog";
import { type Genre, type Picks, toGrade, withPicks } from "../../lib/landing";
import { HAS_ACCOUNTS, SITE_NAME } from "../../lib/site";
import { useAccount } from "../account";
import { AccountMenu } from "../account-menu";
import { calm } from "../board/calm";
import { readSaved, save } from "../saved";
import { cutTo } from "./cut-to";
import { PickFour } from "./four";
import { Genres } from "./genres";
import { GradeSome } from "./grade-some";
import { Sliced } from "./sliced";
import { dropPicks, heldPicks, holdPicks } from "./unfinished";
import { YourPage } from "./your-page";

interface Props {
  popular: Anime[];
  genres: Genre[];
  /** Shows the rankings in place of this page, when both live at the same address. */
  onEnter?: () => void;
}

const NOBODY = [null, null, null, null];
/** What to do, by how many are picked. */
const TO_GO = [
  "Choose your four favorite anime of all time. Search or tap a cover, and it goes up on your Mt. Rushmore.",
  "One down. Three to go.",
  "Halfway there. Two to go.",
  "Last one. Make it count.",
];

/** What a visitor sees first. They pick and grade right here, and what they did goes with them. */
export function Landing({ popular, genres, onEnter }: Props) {
  const { isMember } = useAccount();
  const [four, setFour] = useState<(Anime | null)[]>(NOBODY);
  const [graded, setGraded] = useState<Picks["graded"]>([]);
  const [skipped, setSkipped] = useState<number[]>([]);
  const pitch = useRef<HTMLDivElement>(null);

  const picked = four.flatMap((anime) => anime ?? []);
  const isFull = picked.length === 4;
  const queue = toGrade(popular, picked).filter(({ id }) => !skipped.includes(id) && !graded.some(({ anime }) => anime.id === id));
  const hasPicks = picked.length > 0 || graded.length > 0;
  const canSignIn = HAS_ACCOUNTS && !isMember;

  useLayoutEffect(() => {
    if (isFull && pitch.current && !calm()) animate(pitch.current, { x: [-60, 0], ease: spring({ stiffness: 300, damping: 21 }) });
  }, [isFull]);

  // Picks up where a reload left off.
  useEffect(() => {
    const held = heldPicks();
    if (!held) return;
    setFour(held.four);
    setGraded(held.graded);
    setSkipped(held.skipped);
  }, []);
  useEffect(() => {
    if (four !== NOBODY || graded.length > 0 || skipped.length > 0) holdPicks({ four, graded, skipped });
  }, [four, graded, skipped]);

  /** Keeps what they did in this browser. Someone with a list of their own is only looking, so theirs stays as it is. */
  const keep = () => {
    if (!canSignIn || !hasPicks) return;
    save(withPicks(readSaved(), { four: picked, graded }));
    dropPicks();
  };

  const pick = (anime: Anime) => {
    setGraded((all) => all.filter((one) => one.anime.id !== anime.id));
    setFour((spots) => {
      const free = spots.indexOf(null);
      return free < 0 ? spots : spots.with(free, anime);
    });
  };

  const seeRankings = onEnter
    ? <button type="button" className="go" onClick={() => { keep(); onEnter(); }}>See your rankings</button>
    : <Link href="/" className="go" onClick={keep}>See your rankings</Link>;
  const keepThem = canSignIn && <Link href="/sign-in" className="quiet" onClick={keep}>Sign in to keep them</Link>;

  return (
    <div className="manga landing">
      <header className="site-nav">
        <nav aria-label="Site">
          <p><span>{SITE_NAME}</span></p>
          <Link href="/discover" onClick={keep}><span>Discover</span></Link>
          <Link href="/news" onClick={keep}><span>News</span></Link>
        </nav>
        <AccountMenu onSignIn={keep} />
      </header>

      <main>
        <section className="hero" aria-labelledby="pick">
          <div className="pitch" ref={pitch}>
            <h1 id="pick" data-full={isFull || undefined}>{isFull ? "That’s your" : "Pick your"} <em>four</em></h1>
            {isFull
              ? <p><a href="#rest" className="go" onClick={(event) => { if (cutTo("rest")) event.preventDefault(); }}>Grade the rest</a>{keepThem}</p>
              : <p>{TO_GO[picked.length]}</p>}
          </div>
          <PickFour popular={popular} four={four} onPick={pick} onDrop={(spot) => setFour((spots) => spots.with(spot, null))} />
        </section>

        <section className="honest" id="rest" tabIndex={-1} aria-labelledby="grade">
          <Sliced id="grade">Now grade the rest</Sliced>
          <p className="lead">S+ is an all-timer. F is hours of your life you want back. Be honest.</p>
          <GradeSome
            queue={queue}
            graded={graded}
            onGrade={(anime, grade) => setGraded((all) => [...all, { anime, grade }])}
            onSkip={({ id }) => setSkipped((all) => [...all, id])}
          >
            <p className="keep" data-empty={!hasPicks || undefined}>{seeRankings}{keepThem}</p>
          </GradeSome>
        </section>

        <section className="find" aria-labelledby="find">
          <h2 id="find">Find your next one</h2>
          <p>Open anything that looks good and put it on your watch list.</p>
          <Genres genres={genres} onLeave={keep} />
          <Link href="/discover" className="go" onClick={keep}>See everything</Link>
          <Link href="/news" className="go" onClick={keep}>See everything</Link>
        </section>

        <section className="yours" aria-labelledby="yours">
          <div>
            <h2 id="yours">Your taste, on one page</h2>
            <p>{canSignIn ? "Sign in and it gets its own address, so you can send it to your friends." : "Everything you pick and grade ends up in your rankings."}</p>
            {hasPicks
              ? canSignIn ? <Link href="/sign-in" className="go" onClick={keep}>Sign in to keep it</Link> : seeRankings
              : <a href="#pick" className="go">Pick your four</a>}
          </div>
          <YourPage popular={popular} four={picked} graded={graded} />
        </section>
      </main>
    </div>
  );
}
