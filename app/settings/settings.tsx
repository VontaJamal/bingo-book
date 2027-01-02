"use client";

import Link from "next/link";
import { AccentPicker } from "../accent";
import { useAccount } from "../account";
import type { ProfileReply } from "../api/profile/types";
import { Held, VillageSwitch, WhileOff } from "../profile/switches";
import { IntoPicker, useInto } from "../side";
import { SiteNav } from "../site-nav";
import { STUCK, useSignOut } from "../use-sign-out";
import { type Connection, Connections } from "./ways";

interface Props {
  email: string;
  /** Null until they've picked the name other people see. */
  profile: ProfileReply | null;
  /** Too young for the Village, so there's nothing to switch. */
  isTeen: boolean;
  /** Runs the site, so the reports and blocked people are here too. */
  isOwner: boolean;
  ways: Connection[];
  /** Why connecting another sign-in didn't work, when someone comes back from trying. */
  error: string | undefined;
}

/** Everything about the account itself. What other people see of someone is on their profile. */
export function Settings({ email, profile: savedProfile, isTeen, isOwner, ways, error }: Props) {
  // The page comes with it, so the switch is there before the account is.
  const { profile: profileNow, reports, waiting } = useAccount();
  const profile = profileNow ?? savedProfile;
  const isPaper = useInto() === "manga";
  const { leave, isLeaving, isStuck } = useSignOut();

  return (
    <div className={`manga me settings ${isPaper ? "paper" : ""}`}>
      <SiteNav />
      <main>
        <header><h1>Settings</h1></header>

        <section aria-labelledby="account">
          <h2 id="account">Your account</h2>
          <p className="signed-in">Signed in as {email}</p>
          <div className="leave">
            <button type="button" className="quiet" disabled={isLeaving} onClick={leave}>{isLeaving ? "Signing out…" : "Sign out"}</button>
            <Link href="/me" className="quiet">Your profile</Link>
          </div>
          <p role="alert">{isStuck && STUCK}</p>
        </section>

        {ways.length > 0 && <Connections ways={ways} error={error} />}

        {profile && !isTeen && (
          <section aria-labelledby="seen">
            <h2 id="seen">Who can see you</h2>
            {profile.isHeld ? <p><Held /></p> : <>
              <VillageSwitch profile={profile} />
              {!profile.isListed && <p><WhileOff profile={profile} /></p>}
            </>}
          </section>
        )}

        <section aria-labelledby="look">
          <h2 id="look">How the site looks</h2>
          <div className="pickers">
            {/* This page is the same for every choice, so there's nowhere to go. */}
            <IntoPicker onPick={() => {}} />
            <AccentPicker />
          </div>
        </section>

        {isOwner && (
          <section aria-labelledby="running">
            <h2 id="running">Running the site</h2>
            <ul className="running">
              <li><Link href="/reports" className="all">Reports{reports > 0 && ` (${reports} to look at)`}</Link></li>
              <li><Link href="/blocked" className="all">Blocked people{waiting > 0 && ` (${waiting} waiting)`}</Link></li>
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
