"use client";

import { animate, spring } from "animejs";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Anime } from "../../lib/catalog";
import { bestFirst, type Genre, hasTaste, type Kinds, type Picks, picksOf, savePicks, toGrade, withWhole } from "../../lib/landing";
import { nameOf, toShow } from "../../lib/shows";
import { HAS_ACCOUNTS } from "../../lib/site";
import { startOver, useAccount } from "../account";
import { AccountMenu } from "../account-menu";
import { calm } from "../board/calm";
import { findWhole } from "../board/find-franchise";
import { Brand } from "../brand";
import { readSaved, save, useSaved } from "../saved";
import { type Undoable, UndoBar } from "../undo-bar";
import { cutTo } from "./cut-to";
import { PickFour } from "./four";
import { Genres } from "./genres";
import { GradeSome } from "./grade-some";
import { celebrate } from "./party";
import { Sliced } from "./sliced";
import { VillagePanels } from "./village-panels";
import { YourPage } from "./your-page";

interface Props {
  popular: Anime[];
  genres: Genre[];
  kinds: Kinds;
}

/** Nobody waits for the franchise of what they picked, so it can take its time. */
const PATIENCE_MS = 30_000;
const NONE: Anime[] = [];
const NOTHING_YET: Omit<Picks, "four"> & { four: (Anime | null)[] } = { four: [null, null, null, null], graded: [], whole: {} };
/** Tells two sets of picks apart, whatever gaps they have. */
const toKey = ({ four, graded, whole }: typeof NOTHING_YET) =>
  JSON.stringify([four.flatMap((anime) => (anime ? [[anime.id, whole[nameOf(anime.id)]]] : [])), graded.map(({ anime, grade }) => `${anime.id} ${grade}`).sort()]);
/** What to do, by how many are picked. */
const TO_GO = [
  "Choose your four favorite anime of all time. Search or tap a cover, and it goes up on your Mt. Rushmore.",
  "One down. Three to go.",
  "Halfway there. Two to go.",
  "Last one. Make it count.",
];

/** What a visitor sees first. They pick and grade right here, and what they did goes with them. */
export function Landing({ popular, genres, kinds }: Props) {
  const { isMember, profile } = useAccount();
  const saved = useSaved();
  /** Someone with a list of their own is only looking, so theirs stays as it is. */
  const isVisitor = HAS_ACCOUNTS && !isMember;
  /** The four have gaps where one was taken off, so the others stay where they are. */
  const [{ four, graded, whole }, setPicks] = useState(NOTHING_YET);
  const [skipped, setSkipped] = useState<number[]>([]);
  /** Shows they searched for to grade, newest first. They go before ours. */
  const [wanted, setWanted] = useState<Anime[]>([]);
  /** Their best grades, when they came to pick their four from those. They stay put while they pick. */
  const [offered, setOffered] = useState<Anime[]>(NONE);
  const [last, setLast] = useState<Undoable | null>(null);
  const pitch = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  /** Where the bits fly when all four are up. */
  const air = useRef<HTMLDivElement>(null);
  /** Four that were already here when the page opened don't get a party. */
  const hasJustPicked = useRef(false);
  const wasVisitor = useRef(false);

  const picked = four.flatMap((anime) => anime ?? []);
  const isFull = picked.length === 4;
  const queue = [...new Map([...wanted, ...toGrade(popular, picked, kinds)].map((anime) => [anime.id, anime])).values()].filter(({ id }) => !picked.some((anime) => anime.id === id) && !skipped.includes(id) && !graded.some(({ anime }) => anime.id === id));
  const hasPicks = picked.length > 0 || graded.length > 0;

  // A visitor's picks are in this browser, so they're here again after a reload or a look around the site.
  useLayoutEffect(() => {
    setPicks((now) => {
      const { four, graded, whole } = isVisitor ? picksOf(saved) : { four: [], graded: [], whole: {} };
      if (!isVisitor && now !== NOTHING_YET && !wasVisitor.current) return now;
      if (toKey(now) === toKey({ four, graded, whole })) return now;
      return { four: [0, 1, 2, 3].map((spot) => four[spot] ?? null), graded, whole };
    });
    wasVisitor.current = isVisitor;
  }, [saved, isVisitor]);

  useLayoutEffect(() => {
    if (isFull && hasJustPicked.current && pitch.current && !calm()) animate(pitch.current, { x: [-60, 0], ease: spring({ stiffness: 300, damping: 21 }) });
  }, [isFull]);

  useEffect(() => {
    if (isFull && hasJustPicked.current && hero.current && air.current && !calm()) return celebrate(hero.current, air.current);
  }, [isFull]);

  const change = (changed: Partial<typeof NOTHING_YET>) => {
    const next = { four, graded, whole, ...changed };
    setPicks(next);
    if (isVisitor) save(savePicks(readSaved(), { ...next, four: next.four.flatMap((anime) => anime ?? []) }));
  };

  /** A pick is there for its whole franchise. It goes up right away, and gets the franchise's name once that's found. */
  const pick = (anime: Anime) => {
    const free = four.indexOf(null);
    if (free < 0) return;
    hasJustPicked.current = true;
    const { [nameOf(anime.id)]: _, ...others } = whole;
    change({ four: four.with(free, anime), graded: graded.filter((one) => one.anime.id !== anime.id), whole: others });
    void findWhole(toShow(anime), PATIENCE_MS).then((as) => {
      if (!as) return;
      setPicks((now) => withWhole(now, anime.id, as));
      // They may be on another page by now, so it goes with what's saved then.
      if (isVisitor) save(savePicks(readSaved(), withWhole(picksOf(readSaved()), anime.id, as)));
    });
  };

  const clear = () => {
    const before = readSaved();
    const picks = { four, graded, whole };
    setPicks(NOTHING_YET);
    setSkipped([]);
    setWanted([]);
    setOffered(NONE);
    if (isVisitor) startOver();
    setLast({ text: "All clear. Pick a new four.", undo: () => { setPicks(picks); if (isVisitor) save(before); } });
    document.getElementById("pick")?.scrollIntoView({ block: "center", behavior: calm() ? "instant" : "smooth" });
  };

  const seeRankings = <Link href="/rankings" className="go">See your rankings</Link>;
  const startAgain = hasPicks && <button type="button" className="quiet" onClick={clear}>Start over</button>;
  const keepThem = isVisitor && <Link href="/sign-in" className="quiet">Make a profile to save them</Link>;

  return (
    <div className="manga landing">
      <header className="site-nav">
        <Brand />
        <nav aria-label="Site">
          <Link href="/discover"><span>Discover</span></Link>
          {HAS_ACCOUNTS && <Link href="/village"><span>Village</span></Link>}
          <Link href="/news"><span>News</span></Link>
        </nav>
        <AccountMenu />
      </header>

      <main>
        <section className="hero" aria-labelledby="pick" ref={hero}>
          <div className="pitch" ref={pitch}>
            <h1 id="pick" data-full={isFull || undefined}>
              {isFull
                ? <><span className="whose">{profile ? `${profile.name}’s` : "Your"}</span> <span><em>Mt. Rushmore</em> {profile ? "set!" : "is set!"}</span></>
                : <>Pick your <em>four</em></>}
            </h1>
            {isFull
              ? (
                <p>
                  {isVisitor && <Link href="/sign-in" className="go keep-four">Make a profile to save them</Link>}
                  <a href="#grade-some" className={isVisitor ? "quiet" : "go"} onClick={(event) => { if (cutTo("grade-some")) event.preventDefault(); }}>Grade a few shows</a>
                  {HAS_ACCOUNTS && <Link href="/village" className={isVisitor ? "quiet who" : "go"}>See who likes these</Link>}
                  {startAgain}
                </p>
              )
              : <p>{TO_GO[picked.length]} {startAgain}</p>}
          </div>
          <PickFour popular={popular} first={offered} four={four} whole={whole} onPick={pick} onDrop={(spot) => change({ four: four.with(spot, null) })} />
          <div className="air" ref={air} aria-hidden="true" />
        </section>

        <section className="honest" id="grade-some" tabIndex={-1} aria-labelledby="grade">
          <Sliced id="grade">{queue.length > 0 ? "Grade what you’ve seen" : "Seen anything else?"}</Sliced>
          <p className="lead">{queue.length > 0
            ? hasTaste(picked, kinds) ? "Popular shows a lot like your picks." : "A few famous shows people argue about."
            : "That’s all of ours. Look up any other show you’ve seen and give it a grade."}</p>
          <GradeSome
            queue={queue}
            graded={graded}
            onGrade={(anime, grade) => change({ graded: [...graded, { anime, grade }] })}
            onTakeOff={({ id }) => change({ graded: graded.filter(({ anime }) => anime.id !== id) })}
            onWant={(anime) => {
              setWanted((all) => [anime, ...all.filter(({ id }) => id !== anime.id)]);
              setSkipped((all) => all.filter((id) => id !== anime.id));
            }}
            onSkip={({ id }) => setSkipped((all) => [...all, id])}
          >
            <p className="keep" data-empty={!hasPicks || undefined}>{seeRankings}{keepThem}{startAgain}</p>
          </GradeSome>
        </section>

        <section className="find" aria-labelledby="find">
          <h2 id="find">Find your next watch</h2>
          <p>Open anything that looks good and put it on your watch list.</p>
          <Genres genres={genres} />
          <Link href="/discover" className="go">See everything</Link>
        </section>

        {HAS_ACCOUNTS && <VillagePanels popular={popular} />}

        <section className="yours" aria-labelledby="yours">
          <div>
            <h2 id="yours">What’s your four?</h2>
            <p>{isVisitor ? "Pick them, grade what you’ve seen, then send your page to the friend with terrible taste. Make a profile to get your link." : isMember ? "You’re signed in, so nothing you try here changes your own rankings." : "This is how your picks and grades look together."}</p>
            <p className="onward">
              {!isFull && <a href="#pick" className="go" onClick={() => setOffered(bestFirst(graded).map(({ anime }) => anime))}>{picked.length > 0 ? "Finish your four" : "Pick your four"}</a>}
              {hasPicks && (isVisitor ? <Link href="/sign-in" className={isFull ? "go" : "quiet"}>Make a profile to save it</Link> : isFull && seeRankings)}
            </p>
          </div>
          <YourPage popular={popular} four={picked} graded={graded} whole={whole} />
        </section>
      </main>
      <UndoBar last={last} onDone={() => setLast(null)} />
    </div>
  );
}
