"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useLayoutEffect, useRef, useState } from "react";
import { clubHref } from "../../../lib/club";
import type { Anime } from "../../../lib/catalog";
import { toShow } from "../../../lib/shows";
import { changeProfile, useAccount } from "../../account";
import { calm } from "../../board/calm";
import { Poster } from "../../board/poster";
import { flyFrom } from "../../landing/fly";
import { burst } from "../../landing/party";
import { Tray } from "../../landing/tray";
import { Held, seenBy } from "../../profile/switches";
import { SiteNav } from "../../site-nav";
import { ClubNameBox, NameBox } from "../name-box";
import { LengthBoxes, readLength } from "../plan-boxes";
import { type Choice, nameIn, SeasonBoxes } from "../season-boxes";
import type { Standing } from "../standing";
import { useChange } from "../use-change";
import { useSeasons } from "../../use-seasons";

const NONE: Anime[] = [];
/** When the big cover is about in place, in ms. */
const LANDED = 260;

/** Starting a club: a show, a name and how long to watch. */
export function StartClub({ popular, standing }: { popular: Anime[]; standing: Standing }) {
  const router = useRouter();
  const { profile } = useAccount();
  const { change, isBusy, problem } = useChange();
  useSeasons();
  const [show, setShow] = useState<Anime | null>(null);
  /** The season of it. Until they say, it's the one they picked. */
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
    setChoice({ anime: next, isWhole: false });
    setSaid("");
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
    const id = await change({ do: "start", name: String(data.get("name")), show: choice.anime.id, isWhole: choice.isWhole, ...readLength(form) });
    if (id) router.push(clubHref(id));
  };

  return (
    <div className="manga village club">
      <SiteNav />
      <main>
        <Link className="all" href="/club" transitionTypes={["back"]}>All your clubs</Link>
        <h1>Start an anime watch club</h1>
        <p className="lead">Watch the same show as your friends or family, then see what everyone thought. It’s private: people need your link, and you say yes to each one.</p>
        {standing === "out" ? (
          <p className="sign"><Link className="go" href="/sign-in?to=/club/new">Sign in to start one</Link></p>
        ) : standing === "held" ? (
          <p className="lead"><Held /></p>
        ) : (
          <>
            <Tray popular={popular} first={NONE} picked={show ? [show] : NONE} isFull={false} asking={undefined} onPick={pick} />
            <p className="sr-only" role="status">{show && `${show.title} is your club’s show.`}</p>
            {show && choice && (
              <form className="starting-club" onSubmit={(event) => void start(event)}>
                <div className="drop" key={show.id}>
                  <div className="art" ref={cover}><Poster show={toShow(choice.anime)} big /></div>
                  <div className="air" ref={air} aria-hidden="true" />
                </div>
                <div className="words">
                  <p className="kicker">Your club’s show</p>
                  <h2 className="title" key={show.id}>{nameIn(show)}</h2>
                  <p className="note">Pick another one above to swap it.</p>
                  <SeasonBoxes value={choice} onChange={setChoice} />
                  <div className="boxes">
                    {asksName && <NameBox />}
                    <ClubNameBox />
                    <LengthBoxes label="How long do you get to watch?" days={7} />
                  </div>
                  <button type="submit" className="go" disabled={isBusy}>Start Watch Club</button>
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
