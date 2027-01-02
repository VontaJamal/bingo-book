"use client";

import "./flip.css";
import Link from "next/link";
import { type CSSProperties, useState } from "react";
import { clubPlace } from "../../lib/club";
import { type Grade, GRADES } from "../../lib/rankings";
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

/** For anyone without a club: the best moment of one, where you turn over a card and see what someone thought. The first is face up already. Someone who isn’t signed in hasn’t said what they’re into, so they hear about both. */
export function Flip({ isSignedIn }: { isSignedIn: boolean }) {
  const [open, setOpen] = useState(["Juno"]);
  return (
    <main className="flip">
      <div className="say">
        <h1>{isSignedIn ? <ByInto anime="Start an anime watch club" manga="Start a manga club" both={TITLE} /> : TITLE}</h1>
        <p className="lead">{isSignedIn ? <ByInto anime="Watch the same show as your friends or family" manga="Read the same manga as your friends or family" both={LEAD} /> : LEAD}. Grade it, then see what everyone else said. Only people you let in can see it.</p>
        <p className="sign">{isSignedIn ? <Link className="go" href="/club/new"><ByInto anime="Start Watch Club" manga="Start Manga Club" both="Start a Club" /></Link> : <Link className="go" href="/sign-in?to=/club/new">Sign in to start one</Link>}</p>
      </div>
      <div className="example">
        <div className="art cover"><Poster show={COVER} big /></div>
        <div className="example-show">
          <p className="example-tag">Example club</p>
          <p className="title">{SHOW}</p>
          {CLUB_GIVES && <p className="gives">The club gives it <Place place={CLUB_GIVES} /></p>}
        </div>
        <ul>
          {SAID.map(({ name, grade, take, isKage }, i) => {
            const isOpen = open.includes(name);
            return (
              <li key={name} style={{ "--i": i } as CSSProperties}>
                <button type="button" aria-expanded={isOpen} aria-label={`${name}’s card`} onClick={() => setOpen(isOpen ? open.filter((other) => other !== name) : [...open, name])} />
                <div className="card">
                  <div className="back" aria-hidden><span>{name}</span></div>
                  <div className="face" aria-hidden={!isOpen}>
                    <p className="who"><b>{name}</b>{isKage && <em>Club Kage</em>}<Place place={placeOf(grade)} /></p>
                    <blockquote>{take}</blockquote>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="made-up">{new Intl.ListFormat("en").format(SAID.map(({ name }) => name))} are made up. Flip a card to see what they’d say.</p>
      </div>
    </main>
  );
}
