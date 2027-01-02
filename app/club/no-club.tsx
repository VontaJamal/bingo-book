"use client";

import "./no-club.css";
import Link from "next/link";
import type { CSSProperties } from "react";
import { clubPlace, findHref } from "../../lib/club";
import { type Grade, GRADES } from "../../lib/rankings";
import { useAccount } from "../account";
import { Poster } from "../board/poster";
import { ByInto } from "../side";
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
const CLUB_GIVES = clubPlace(SAID.map(({ grade }) => placeOf(grade)));

const TITLE = "Start an anime or manga club";
const LEAD = "Watch or read the same thing as your friends or family";

/** For anyone without a club: what one is like once everybody has graded the show. Someone who isn’t signed in hasn’t said what they’re into, so they hear about both. */
export function NoClub({ isSignedIn }: { isSignedIn: boolean }) {
  const { isTeen } = useAccount();
  return (
    <main className="no-club">
      <div className="say">
        <h1>{isSignedIn ? <ByInto anime="Start an anime watch club" manga="Start a manga club" both={TITLE} /> : TITLE}</h1>
        <p className="lead">{isSignedIn ? <ByInto anime="Watch the same show as your friends or family" manga="Read the same manga as your friends or family" both={LEAD} /> : LEAD}. Grade it, then see what everyone else said. Only people you let in can see what you said.</p>
        <p className="sign">{isSignedIn ? <Link className="go" href="/club/new"><ByInto anime="Start Watch Club" manga="Start Manga Club" both="Start a Club" /></Link> : <Link className="go" href="/sign-in?to=/club/new">Sign in to start one</Link>}{!isTeen && <Link className="all" href={findHref()}>Find a public club</Link>}</p>
      </div>
      <div className="example">
        <div className="art cover"><Poster show={COVER} big /></div>
        <div className="example-show">
          <p className="example-tag">Example club</p>
          <p className="title">{SHOW}</p>
          {CLUB_GIVES && <p className="gives">The club gives it <Place place={CLUB_GIVES} /></p>}
        </div>
        <ul>
          {SAID.map(({ name, grade, take, isKage }, i) => (
            <li key={name} style={{ "--i": i } as CSSProperties}>
              <p className="who"><b>{name}</b>{isKage && <em>Club Kage</em>}<Place place={placeOf(grade)} /></p>
              <blockquote>{take}</blockquote>
            </li>
          ))}
        </ul>
        <p className="made-up">{new Intl.ListFormat("en").format(SAID.map(({ name }) => name))} are made up.</p>
      </div>
    </main>
  );
}
