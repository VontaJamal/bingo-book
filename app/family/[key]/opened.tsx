"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { VILLAGE_AGE } from "../../../lib/age";
import type { Opened as Found } from "../../../lib/server/family";
import { profileHref } from "../../../lib/site";
import { SiteNav } from "../../site-nav";
import { useFamily } from "../use-family";

const EVERY = 4_000;
/** About 15 minutes of looking at it. After that they can reload the page. */
const MOST_LOOKS = 225;

/** Asks again until the kid has typed the numbers, while someone is looking at the page. */
export function useWaiting(isWaiting: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!isWaiting) return;
    let looks = 0;
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (++looks > MOST_LOOKS) return clearInterval(timer);
      router.refresh();
    }, EVERY);
    return () => clearInterval(timer);
  }, [isWaiting, router]);
}

/** A family link, the way a grown-up sees it. It doesn't say whose it is until the kid has finished it. */
export function Opened({ link, linkKey, opened }: { link: string; linkKey: string; opened: Found | { is: "out" } }) {
  const { change, isBusy, problem } = useFamily();
  useWaiting(opened.is === "opened");
  return (
    <div className="manga">
      <SiteNav />
      <main className="sign-in">
        {opened.is === "out" && <>
          <h1>See your kid’s profile</h1>
          <p>Your kid sent you this to show you their anime rankings. Sign in with your own account, or make one, and you’ll come back here.</p>
          <Link href={`/sign-in?to=${link}`} className="go site-button">Sign in</Link>
        </>}
        {opened.is === "new" && <>
          <h1>See your kid’s profile</h1>
          <p>Your kid sent you this to show you their anime rankings. Next, you get 6 numbers to read to them. The link works once.</p>
          <button type="button" className="go site-button" disabled={isBusy} onClick={() => void change({ do: "open", key: linkKey })}>I’m their parent or guardian</button>
        </>}
        {opened.is === "opened" && <>
          <h1>Read these to your kid</h1>
          <p>In person or on a call. Once they’ve typed them in, you can see their profile.</p>
          <p className="numbers" aria-label={[...opened.code].join(" ")}><span>{opened.code.slice(0, 3)}</span><span>{opened.code.slice(3)}</span></p>
          <p role="status">Waiting for your kid…</p>
        </>}
        {opened.is === "done" && <>
          <h1>You’re in</h1>
          <p role="status">You can see {opened.name}’s profile now. It’s on your own profile page too.</p>
          <Link href={profileHref(opened.handle)} className="go site-button">See {opened.name}’s profile</Link>
        </>}
        {opened.is === "gone" && <>
          <h1>This link doesn’t work anymore</h1>
          <p>It was already used, or it ran out. Ask your kid to make a new one.</p>
        </>}
        {opened.is === "not for you" && <>
          <h1>This link is for a parent</h1>
          <p>It only works for someone who’s {VILLAGE_AGE} or older. If you made it, send it to your parent.</p>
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
