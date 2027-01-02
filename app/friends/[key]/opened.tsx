"use client";

import Link from "next/link";
import type { Opened as Found } from "../../../lib/server/friends";
import { profileHref } from "../../../lib/site";
import { useWaiting } from "../../family/[key]/opened";
import { SiteNav } from "../../site-nav";
import { useFriends } from "../use-friends";

/** A friend link, the way the friend sees it. It doesn't say whose it is until the numbers were typed. */
export function Opened({ link, linkKey, opened }: { link: string; linkKey: string; opened: Found | { is: "out" } }) {
  const { change, isBusy, problem } = useFriends();
  useWaiting(opened.is === "opened");
  return (
    <div className="manga">
      <SiteNav />
      <main className="sign-in">
        {opened.is === "out" && <>
          <h1>Add your friend</h1>
          <p>A friend sent you this so you can see each other’s anime rankings. Sign in with your own account, or make one, and you’ll come back here.</p>
          <Link href={`/sign-in?to=${link}`} className="go site-button">Sign in</Link>
        </>}
        {opened.is === "new" && <>
          <h1>Add your friend</h1>
          <p>You’ll see each other’s profile: rankings, watch list and music. Only do this if you know who sent you the link in real life.</p>
          <p>Next, you get 6 numbers to tell your friend.</p>
          <button type="button" className="go site-button" disabled={isBusy} onClick={() => void change({ do: "open", key: linkKey })}>I know who sent this</button>
        </>}
        {opened.is === "opened" && <>
          <h1>Tell your friend these numbers</h1>
          <p>In person or on a call. Once they’ve typed them in, you’re friends here.</p>
          <p className="numbers" aria-label={[...opened.code].join(" ")}><span>{opened.code.slice(0, 3)}</span><span>{opened.code.slice(3)}</span></p>
          <p role="status">Waiting for your friend…</p>
        </>}
        {opened.is === "done" && <>
          <h1>You’re friends</h1>
          <p role="status">You and {opened.name} can see each other’s profile now. All your friends are on your own profile page.</p>
          <Link href={profileHref(opened.handle)} className="go site-button">See {opened.name}’s profile</Link>
        </>}
        {opened.is === "yours" && <>
          <h1>This is your link</h1>
          <p>Send it to your friends. They tell you the numbers they see, and you type them in on your profile.</p>
          <Link href="/me" className="go site-button">Go to your profile</Link>
        </>}
        {opened.is === "no name" && <>
          <h1>Pick your name first</h1>
          <p>Your friend will see it. Pick one on your profile, then open this link again.</p>
          <Link href="/me" className="go site-button">Pick your name</Link>
        </>}
        {opened.is === "parent first" && <>
          <h1>Connect a parent first</h1>
          <p>Use “Show it to a parent” on your profile. Once your parent is connected, open this link again.</p>
          <Link href="/me" className="go site-button">Go to your profile</Link>
        </>}
        {opened.is === "stopped" && <>
          <h1>A parent said no</h1>
          <p>A parent stopped this one. They can allow it again on their own profile page.</p>
        </>}
        {opened.is === "gone" && <>
          <h1>This link doesn’t work anymore</h1>
          <p>It ran out, or your friend stopped it. Ask them for a new one.</p>
        </>}
        {opened.is === "not for you" && <>
          <h1>This link isn’t for you</h1>
          <p>It doesn’t work with your account.</p>
        </>}
        {opened.is === "held" && <>
          <h1>Not yet</h1>
          <p>Your profile has to be approved before you can use this link.</p>
        </>}
        <p className="problem" role="alert">{problem}</p>
      </main>
    </div>
  );
}
