"use client";

import "./flip.css";
import Link from "next/link";
import { type CSSProperties, useState } from "react";
import { clubPlace } from "../../lib/club";
import { COLORS } from "../../lib/colors";
import { type Grade, GRADES } from "../../lib/rankings";
import { GradeMark, sayGrade } from "../board/grade-mark";
import { Poster } from "../board/poster";
import { Place } from "../village/place";

const pic = (size: "medium" | "large") => `https://s4.anilist.co/file/anilistcdn/media/anime/cover/${size}/bx1535-kUgkcrfOrkUM.jpg`;
const SHOW = "Death Note";
const COVER = { label: SHOW, cover: { large: pic("medium"), extraLarge: pic("large"), color: null } };
/** Made-up people, to show what a club is like. */
const SAID: { name: string; grade: Grade; take: string; isKage?: boolean }[] = [
  { name: "Juno", grade: "S", take: "He eats a potato chip like it’s a boss fight. Perfect show.", isKage: true },
  { name: "Dre", grade: "C+", take: "First half, amazing. Second half, I was folding laundry." },
  { name: "Mika", grade: "A", take: "I switched sides four times and I’m still not sure." },
];

const placeOf = (grade: Grade) => GRADES.indexOf(grade) + 1;
const TAPS = ["S", "A", "B", "C", "D", "F"] as const satisfies readonly Grade[];

/** For anyone without a club: try the best moment of one. The others' cards are face down until you give the show a grade. */
export function Flip({ isSignedIn }: { isSignedIn: boolean }) {
  const [mine, setMine] = useState<Grade | null>(null);
  const all = mine && clubPlace([...SAID.map(({ grade }) => placeOf(grade)), placeOf(mine)]);
  return (
    <main className="flip">
      <div className="say">
        <h1>Start an anime club</h1>
        <p className="lead">Watch the same show as your friends or family. Grade it, then see what everyone else said. Only people you let in can see it.</p>
        <p className="sign">{isSignedIn ? <Link className="go" href="/club/new">Start a club</Link> : <Link className="go" href="/sign-in?to=/club/new">Sign in to start one</Link>}</p>
      </div>
      <div className="table" data-open={mine !== null || undefined}>
        <div className="art cover"><Poster show={COVER} big /></div>
        <div className="try">
          <p className="club-name">The Night Owls</p>
          <p className="ask-you">{mine ? <><span>The club gives <i>{SHOW}</i></span> {all && <Place place={all} />}</> : <span>What would you give <i>{SHOW}</i>?</span>}</p>
          <div className="pad" role="group" aria-label={`Grade ${SHOW}`}>
            {TAPS.map((grade) => <button key={grade} type="button" aria-pressed={mine === grade} aria-label={sayGrade(grade)} style={{ "--c": COLORS[grade][0], "--on": COLORS[grade][1] } as CSSProperties} onClick={() => setMine(grade)}><GradeMark grade={grade} /></button>)}
          </div>
          <p className="hush" role="status">{mine ? "They’re all face up now." : "Three people already graded it. Give it yours to flip their cards."}</p>
        </div>
        <ul>
          {SAID.map(({ name, grade, take, isKage }, i) => (
            <li key={name} style={{ "--i": i } as CSSProperties}>
              <div className="card">
                <div className="back" aria-hidden={mine !== null}><span>{name}</span><small>graded it</small></div>
                <div className="face" aria-hidden={mine === null}>
                  <p className="who"><b>{name}</b>{isKage && <em>Club Kage</em>}<Place place={placeOf(grade)} /></p>
                  <blockquote>{take}</blockquote>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
