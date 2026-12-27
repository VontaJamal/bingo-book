"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";
import { type ClubShow, clubHref, MOST_NAME, type OpenClub } from "../../lib/club";
import { changeProfile, useAccount } from "../account";
import { SiteNav } from "../site-nav";
import { useIsHere } from "../use-is-here";
import { GroupBoxes, LengthBoxes, myZone, readGroup, readLength } from "./meeting-boxes";
import { NameBox } from "./name-box";
import { OpenClubs } from "./open-clubs";
import { PickShow } from "./pick-show";
import { useChange } from "./use-change";

/** Starting a club: a show, a name and a meeting. */
export function StartClub({ shows, open, isIn, hasName }: { shows: ClubShow[]; open: OpenClub[]; isIn: boolean; hasName: boolean }) {
  const router = useRouter();
  const isHere = useIsHere();
  const { profile } = useAccount();
  const { change, isBusy, problem } = useChange();
  const [show, setShow] = useState<ClubShow | null>(null);
  const [asksName] = useState(!hasName);
  const [said, setSaid] = useState("");
  const name = useRef<HTMLInputElement>(null);

  const start = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!show) return setSaid("Pick your first show.");
    setSaid("");
    const data = new FormData(form);
    if (asksName && !profile && !(await changeProfile({ name: String(data.get("me")).trim() }))) return setSaid("Your name didn’t save. Try again.");
    const id = await change({ do: "start", name: String(data.get("name")), show, ...readLength(form), ...readGroup(form), zone: myZone() });
    if (id) router.push(clubHref(id));
  };

  return (
    <div className="manga village club">
      <SiteNav />
      <main>
        <Link className="all" href="/village" transitionTypes={["back"]}>Back to the Village</Link>
        <h1>Start an anime club</h1>
        <p className="lead">Everyone watches the same show, then you get on a video call and talk about it.</p>
        {isIn ? (
          <form className="starting-club" onSubmit={(event) => void start(event)}>
            <PickShow title="Pick your first show" shows={shows} picked={show ? [show.id] : []} onPick={(next) => { setShow(next); setSaid(""); if (!show) name.current?.focus({ preventScroll: true }); }} />
            <p className="picked" role="status">{show && <>First up: <strong>{show.title}</strong></>}</p>
            <div className="boxes">
              {asksName && <NameBox />}
              <label>Name your club<input ref={name} name="name" maxLength={MOST_NAME} pattern=".*\S.*" autoComplete="off" required /></label>
              {isHere && <LengthBoxes label="How long do you get to watch?" days={7} />}
              <GroupBoxes />
            </div>
            <button type="submit" className="go" disabled={isBusy}>Start the club</button>
            <p className="problem" role="alert">{said || problem}</p>
          </form>
        ) : (
          <p className="sign"><Link className="go" href="/sign-in?to=/club">Sign in to start one</Link></p>
        )}
        {open.length > 0 && <OpenClubs title="Or join an open club" clubs={open} />}
      </main>
    </div>
  );
}
