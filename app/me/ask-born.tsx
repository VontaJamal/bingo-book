"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { syncNow } from "../account";
import type { BornReply, BornRequest } from "../api/born/types";
import { authClient } from "../auth-client";
import { BornForm } from "../born-form";
import { useBusy } from "../click-feedback";
import { SiteNav } from "../site-nav";

/** Stands before someone's page once. Someone new can't do anything with their account until they've answered. */
export function AskBorn({ isNew }: { isNew: boolean }) {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [isLoading, startLoading] = useTransition();
  const [problem, setProblem] = useState("");
  const isBusy = isSending || isLoading;
  useBusy(isBusy);

  const save = async (month: string, day: string, year: string) => {
    setIsSending(true);
    const body: BornRequest = { month, day, year };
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
        <h1>When were you born?</h1>
        <BornForm hint="We ask everyone once. Other people never see it." isBusy={isBusy} onAnswer={(month, day, year) => void save(month, day, year)} onProblem={setProblem}>
          {isNew && <div className="others"><button type="button" className="quiet" disabled={isBusy} onClick={() => void leave()}>Sign out</button></div>}
        </BornForm>
        <p className="problem" role="alert" id="sign-in-problem">{problem}</p>
        <Link href="/privacy" className="quiet">What we keep, and who can see it</Link>
      </main>
    </div>
  );
}
