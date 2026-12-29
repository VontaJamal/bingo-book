"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { syncNow } from "../account";
import type { BornRequest } from "../api/born/types";
import { BornForm } from "../born-form";
import { useBusy } from "../click-feedback";
import { SiteNav } from "../site-nav";

/** Stands before someone's page once, when their profile is from before the site asked new people this. */
export function AskBorn() {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [isLoading, startLoading] = useTransition();
  const [problem, setProblem] = useState("");
  const isBusy = isSending || isLoading;
  useBusy(isBusy);

  const save = async (month: string, year: string) => {
    setIsSending(true);
    const body: BornRequest = { month, year };
    const isSaved = await fetch("/api/born", { method: "POST", body: JSON.stringify(body) }).then(({ ok }) => ok, () => false);
    setIsSending(false);
    if (isSaved) {
      startLoading(() => router.refresh());
      void syncNow(); // The menu depends on it too.
    }
    else setProblem("That didn’t save. Try again in a minute.");
  };

  return (
    <div className="manga">
      <SiteNav />
      <main className="sign-in">
        <h1>When were you born?</h1>
        <BornForm hint="We ask everyone once. Other people never see it." isBusy={isBusy} onAnswer={(month, year) => void save(month, year)} onProblem={setProblem} />
        <p className="problem" role="alert" id="sign-in-problem">{problem}</p>
        <Link href="/privacy" className="quiet">What we keep, and who can see it</Link>
      </main>
    </div>
  );
}
