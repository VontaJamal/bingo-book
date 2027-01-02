"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useLayoutEffect, useRef, useState } from "react";
import { clubHref, FIRST_CHAPTERS, wordsFor } from "../../../lib/club";
import type { Anime } from "../../../lib/catalog";
import { toShow } from "../../../lib/shows";
import { changeProfile, useAccount } from "../../account";
import { calm } from "../../board/calm";
import { Poster } from "../../board/poster";
import { flyFrom } from "../../landing/fly";
import { burst } from "../../landing/party";
import { Tray } from "../../landing/tray";
import { PartBoxes } from "../chapter-boxes";
import { Held, seenBy } from "../../profile/switches";
import { useInto } from "../../side";
import { SiteNav } from "../../site-nav";
import { ClubNameBox, NameBox } from "../name-box";
import { LengthBoxes, readLength } from "../plan-boxes";
import { PublicBoxes, readMost } from "../public-boxes";
import { type Choice, nameIn } from "../season-boxes";
import type { Standing } from "../standing";
import { useChange } from "../use-change";
import { useSeasons } from "../../use-seasons";

const NONE: Anime[] = [];
/** When the big cover is about in place, in ms. */
const LANDED = 260;

/** Anime or manga, only for someone who has manga on their site. */
const KindBoxes = ({ isManga, onChange }: { isManga: boolean; onChange: (isManga: boolean) => void }) => (
  <fieldset className="which-season kind-of-club">
    <legend>What’s the club for?</legend>
    {[false, true].map((one) => (
      <label key={`${one}`}>
        <input type="radio" name="kind" checked={one === isManga} onChange={() => onChange(one)} />
        <span><strong>{one ? "Manga" : "Anime"}</strong></span>
      </label>
    ))}
  </fieldset>
);

/** Starting a club: a show or a manga, a name and how long to watch or read. */
export function StartClub({ popular, standing }: { popular: Anime[]; standing: Standing }) {
  const router = useRouter();
  const { profile, isTeen } = useAccount();
  const { change, isBusy, problem } = useChange();
  useSeasons();
  const into = useInto();
  const [kind, setKind] = useState<"anime" | "manga" | null>(null);
  const isManga = (kind ?? into) === "manga";
  const words = wordsFor(isManga);
  const [show, setShow] = useState<Anime | null>(null);
  /** The season or the chapters of it. Until they say, it's the season they picked, or the first chapters. */
  const [choice, setChoice] = useState<Choice | null>(null);
  const [asksName] = useState(standing === "nameless");
  const [said, setSaid] = useState("");
  /** Where the cover they tapped was, so the big one can come from there. */
  const from = useRef<DOMRect | null>(null);
  const cover = useRef<HTMLDivElement>(null);
  const air = useRef<HTMLDivElement>(null);

  const pick = (next: Anime, tile: Element) => {
    from.current = tile.getBoundingClientRect();
    setShow(next);
    setChoice({ anime: next, isWhole: false, upTo: isManga ? FIRST_CHAPTERS : null });
    setSaid("");
  };

  const changeKind = (toManga: boolean) => {
    setKind(toManga ? "manga" : "anime");
    setShow(null);
    setChoice(null);
  };

  // The show they pick flies out of the row and lands big.
  useLayoutEffect(() => {
    const [box, big, sky] = [from.current, cover.current, air.current];
    from.current = null;
    if (!box || !big || !sky) return;
    big.scrollIntoView({ block: "nearest", behavior: calm() ? "instant" : "smooth" });
    if (calm()) return;
    flyFrom(big, box);
    const landed = setTimeout(() => burst(sky, sky.clientWidth / 2, sky.clientHeight / 2, 22, sky.clientWidth * 0.8), LANDED);
    return () => clearTimeout(landed);
  }, [show]);

  const start = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!choice) return;
    setSaid("");
    const data = new FormData(form);
    if (asksName && !profile && !(await changeProfile({ name: String(data.get("me")).trim(), ...seenBy(false) }))) return setSaid("Your name didn’t save. Try again.");
    const id = await change({ do: "start", name: String(data.get("name")), isManga, show: choice.anime.id, isWhole: choice.isWhole, upTo: choice.upTo, ...readLength(form), most: readMost(form) });
    if (id) router.push(clubHref(id));
  };

  return (
    <div className={`manga village club ${isManga ? "paper" : ""}`}>
      <SiteNav />
      <main>
        <Link className="all" href="/club" transitionTypes={["back"]}>All your clubs</Link>
        <h1>{standing === "out" ? "Start an anime or manga club" : isManga ? "Start a manga club" : "Start an anime watch club"}</h1>
        <p className="lead">{standing === "out" ? "Watch or read the same thing" : isManga ? "Read the same manga" : "Watch the same show"} as your friends or family, then see what everyone thought. It’s private unless you make it public, and you say yes to each person.</p>
        {standing === "out" ? (
          <p className="sign"><Link className="go" href="/sign-in?to=/club/new">Sign in to start one</Link></p>
        ) : standing === "held" ? (
          <p className="lead"><Held /></p>
        ) : (
          <>
            <KindBoxes isManga={isManga} onChange={changeKind} />
            <Tray key={words.one} isManga={isManga} popular={popular} first={NONE} picked={show ? [show] : NONE} isFull={false} onPick={pick} />
            <p className="sr-only" role="status">{show && `${show.title} is your club’s ${words.one}.`}</p>
            {show && choice && (
              <form className="starting-club" onSubmit={(event) => void start(event)}>
                <div className="drop" key={show.id}>
                  <div className="art" ref={cover}><Poster show={toShow(choice.anime)} big /></div>
                  <div className="air" ref={air} aria-hidden="true" />
                </div>
                <div className="words">
                  <p className="kicker">Your club’s {words.one}</p>
                  <h2 className="title" key={show.id}>{nameIn(show)}</h2>
                  <p className="note">Pick another one above to swap it.</p>
                  <PartBoxes isManga={isManga} value={choice} onChange={setChoice} />
                  <div className="boxes">
                    {asksName && <NameBox />}
                    <ClubNameBox />
                    <LengthBoxes label={`How long do you get to ${words.do}?`} days={7} />
                  </div>
                  {!isTeen && <PublicBoxes isManga={isManga} first={null} />}
                  <button type="submit" className="go" disabled={isBusy}>{isManga ? "Start Manga Club" : "Start Watch Club"}</button>
                  <p className="problem" role="alert">{said || problem}</p>
                </div>
              </form>
            )}
          </>
        )}
      </main>
    </div>
  );
}
