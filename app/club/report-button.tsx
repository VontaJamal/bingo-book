"use client";

import { useState } from "react";
import { type Reported, type Why, WHYS } from "../../lib/report";
import { useChange } from "./use-change";

interface Props {
  club: string;
  what: Reported;
  /** What the button is for. */
  says: string;
  /** The button itself says it too. Without it, it's only "Report", because it's right below what it's about. */
  isSaid?: boolean;
}

/** Tells the owner of the site that something's wrong. It asks what, in its own place. */
export function ReportButton({ club, what, says, isSaid = false }: Props) {
  const { change, isBusy, problem } = useChange();
  const [step, setStep] = useState<"closed" | "asking" | "sent">("closed");
  if (step === "sent") return <p className="report" role="status">Thanks. We’ll look at it, and they won’t know it was you.</p>;
  if (step === "closed") return <p className="report"><button type="button" className="quiet" aria-label={says} onClick={() => setStep("asking")}>{isSaid ? says : "Report"}</button></p>;
  const send = async (why: Why) => {
    if (await change({ do: "report", club, why, what })) setStep("sent");
  };
  return (
    <div className="report" role="group" aria-label={says}>
      <p>What’s wrong? They won’t know it was you.</p>
      {(Object.keys(WHYS) as Why[]).map((why, i) => <button key={why} type="button" className="extra" autoFocus={i === 0} disabled={isBusy} onClick={() => void send(why)}>{WHYS[why]}</button>)}
      <button type="button" className="quiet" onClick={() => setStep("closed")}>Cancel</button>
      {problem && <p className="problem" role="alert">{problem}</p>}
    </div>
  );
}
