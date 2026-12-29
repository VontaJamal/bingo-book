"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { CLUB_NAMES, type ClubName, clubHref } from "../../../lib/club";
import type { Anime } from "../../../lib/catalog";
import { changeProfile, useAccount } from "../../account";
import { Poster } from "../../board/poster";
import { Held, seenBy } from "../../profile/switches";
import { SiteNav } from "../../site-nav";
import { useIsHere } from "../../use-is-here";
import { NameBox } from "../name-box";
import { PickShow, posterOf } from "../pick-show";
import { LengthBoxes, readLength } from "../plan-boxes";
import type { Standing } from "../standing";
import { useChange } from "../use-change";

/** Starting a club: a show, a name and how long to watch. */
export function StartClub({ standing }: { standing: Standing }) {
  const router = useRouter();
  const isHere = useIsHere();
  const { profile } = useAccount();
  const { change, isBusy, problem } = useChange();
  const [show, setShow] = useState<Anime | null>(null);
  const [asksName] = useState(standing === "nameless");
  const [said, setSaid] = useState("");

  const start = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!show) return setSaid("Pick your first show.");
    setSaid("");
    const data = new FormData(form);
    if (asksName && !profile && !(await changeProfile({ name: String(data.get("me")).trim(), ...seenBy(false) }))) return setSaid("Your name didn’t save. Try again.");
    const id = await change({ do: "start", name: data.get("name") as ClubName, show: show.id, ...readLength(form) });
    if (id) router.push(clubHref(id));
  };

  return (
    <div className="manga village club">
      <SiteNav />
      <main>
        <Link className="all" href="/club" transitionTypes={["back"]}>All your clubs</Link>
        <h1>Start an anime club</h1>
        <p className="lead">Watch the same show as your friends or family, then see what everyone thought. It’s private: people need your link, and you say yes to each one.</p>
        {standing === "out" ? (
          <p className="sign"><Link className="go" href="/sign-in?to=/club/new">Sign in to start one</Link></p>
        ) : standing === "held" ? (
          <p className="lead"><Held /></p>
        ) : (
          <form className="starting-club" onSubmit={(event) => void start(event)}>
            <h2>Your first show</h2>
            <p className="picked" role="status">{show && <><span className="art"><Poster show={posterOf(show)} /></span><strong>{show.title}</strong></>}</p>
            <PickShow label={show ? "Search for another one" : "Search for a show"} onPick={(next) => { setShow(next); setSaid(""); }} />
            <div className="boxes">
              {asksName && <NameBox />}
              <label>Pick a name for your club<select name="name" defaultValue="" required>
                <option value="" disabled>Pick one</option>
                {CLUB_NAMES.map((one) => <option key={one}>{one}</option>)}
              </select></label>
              {isHere && <LengthBoxes label="How long do you get to watch?" days={7} />}
            </div>
            <button type="submit" className="go" disabled={isBusy}>Start the club</button>
            <p className="problem" role="alert">{said || problem}</p>
          </form>
        )}
      </main>
    </div>
  );
}
