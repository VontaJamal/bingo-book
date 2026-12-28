"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";
import { CLUB_NAMES, type ClubName, type ClubShow, clubHref } from "../../lib/club";
import { changeProfile, useAccount } from "../account";
import { Held } from "../profile/switches";
import { SiteNav } from "../site-nav";
import { useIsHere } from "../use-is-here";
import { NameBox } from "./name-box";
import { PickShow } from "./pick-show";
import { LengthBoxes, MostBox, readLength } from "./plan-boxes";
import { useChange } from "./use-change";

/** Whether the one looking can be in a club: not signed in, without a name yet, waiting for the owner of the site, or good to go. */
export type Standing = "out" | "nameless" | "held" | "ok";

/** Starting a club: a show, a name and how long to watch. */
export function StartClub({ shows, standing }: { shows: ClubShow[]; standing: Standing }) {
  const router = useRouter();
  const isHere = useIsHere();
  const { profile } = useAccount();
  const { change, isBusy, problem } = useChange();
  const [show, setShow] = useState<ClubShow | null>(null);
  const [asksName] = useState(standing === "nameless");
  const [said, setSaid] = useState("");
  const name = useRef<HTMLSelectElement>(null);

  const start = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!show) return setSaid("Pick your first show.");
    setSaid("");
    const data = new FormData(form);
    if (asksName && !profile && !(await changeProfile({ name: String(data.get("me")).trim() }))) return setSaid("Your name didn’t save. Try again.");
    const id = await change({ do: "start", name: data.get("name") as ClubName, show: show.id, ...readLength(form), most: Number(data.get("most")) });
    if (id) router.push(clubHref(id));
  };

  return (
    <div className="manga village club">
      <SiteNav />
      <main>
        <Link className="all" href="/village" transitionTypes={["back"]}>Back to the Village</Link>
        <h1>Start an anime club</h1>
        <p className="lead">Watch the same show as your friends or family, then see what everyone thought. It’s private: people need your link, and you say yes to each one.</p>
        {standing === "out" ? (
          <p className="sign"><Link className="go" href="/sign-in?to=/club">Sign in to start one</Link></p>
        ) : standing === "held" ? (
          <p className="lead"><Held /></p>
        ) : (
          <form className="starting-club" onSubmit={(event) => void start(event)}>
            <PickShow title="Pick your first show" shows={shows} picked={show ? [show.id] : []} onPick={(next) => { setShow(next); setSaid(""); if (!show) name.current?.focus({ preventScroll: true }); }} />
            <p className="picked" role="status">{show && <>First up: <strong>{show.title}</strong></>}</p>
            <div className="boxes">
              {asksName && <NameBox />}
              <label>Pick a name for your club<select ref={name} name="name" defaultValue="" required>
                <option value="" disabled>Pick one</option>
                {CLUB_NAMES.map((one) => <option key={one}>{one}</option>)}
              </select></label>
              {isHere && <LengthBoxes label="How long do you get to watch?" days={7} />}
              <MostBox />
            </div>
            <button type="submit" className="go" disabled={isBusy}>Start the club</button>
            <p className="problem" role="alert">{said || problem}</p>
          </form>
        )}
      </main>
    </div>
  );
}
