"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { syncNow } from "../account";
import type { BornReply, BornRequest } from "../api/born/types";
import { authClient } from "../auth-client";
import { BornForm, MONTHS } from "../born-form";
import { useBusy } from "../click-feedback";
import { SiteNav } from "../site-nav";

/** Stands before someone's page once. Someone new can't do anything with their account until they've answered. */
export function AskBorn({ isNew }: { isNew: boolean }) {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [isLoading, startLoading] = useTransition();
  const [problem, setProblem] = useState("");
  /** What they picked, before it's saved. It can't be changed after that, so they get to look at it once more. */
  const [picked, setPicked] = useState<BornRequest | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const wasPicked = useRef(false);
  useEffect(() => {
    if (!!picked !== wasPicked.current) heading.current?.focus();
    wasPicked.current = !!picked;
  }, [picked]);
  const isBusy = isSending || isLoading;
  useBusy(isBusy);

  const save = async (body: BornRequest) => {
    setProblem("");
    setIsSending(true);
    const reply = await fetch("/api/born", { method: "POST", body: JSON.stringify(body) })
      .then((response) => (response.ok ? (response.json() as Promise<BornReply>) : null)).catch(() => null);
    // The sign-in page tells someone who's too young what they can do here.
    if (reply && !reply.isIn) return location.assign("/sign-in");
    setIsSending(false);
    if (!reply) return setProblem("That didn’t save. Try again in a minute.");
    startLoading(() => router.refresh());
    void syncNow(); // The menu depends on it too.
  };

  /** Nothing went into the account yet, so unlike signing out in the menu, this leaves their list in the browser. */
  const leave = async () => {
    setIsSending(true);
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (!error) return location.assign("/");
    setIsSending(false);
    setProblem("That didn’t work. Try again in a minute.");
  };

  return (
    <div className="manga">
      <SiteNav />
      <main className="sign-in">
        <h1 ref={heading} tabIndex={-1}>{picked ? "Is that right?" : "When were you born?"}</h1>
        {picked && (
          <>
            <p>You were born on {MONTHS[Number(picked.month) - 1]} {picked.day}, {picked.year}. You can’t change this later.</p>
            <button type="button" className="go" disabled={isBusy} onClick={() => void save(picked)}>Yes, that’s right</button>
            <div className="others"><button type="button" className="quiet" disabled={isBusy} onClick={() => { setProblem(""); setPicked(null); }}>Change it</button></div>
          </>
        )}
        {/* It stays, so what they picked is still there when they want to change it. */}
        <div hidden={!!picked}>
          <BornForm hint="We ask everyone once. Other people never see it." isBusy={isBusy} onAnswer={(month, day, year) => setPicked({ month, day, year })} onProblem={setProblem}>
            {isNew && <div className="others"><button type="button" className="quiet" disabled={isBusy} onClick={() => void leave()}>Sign out</button></div>}
          </BornForm>
        </div>
        <p className="problem" role="alert" id="sign-in-problem">{problem}</p>
        <Link href="/privacy" className="quiet">What we keep, and who can see it</Link>
      </main>
    </div>
  );
}
