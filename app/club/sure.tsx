"use client";

import { useState } from "react";

interface Props {
  children: string;
  ask: string;
  yes: string;
  onYes: () => void;
  /** How the first button looks. */
  look?: "quiet" | "extra";
  isBusy?: boolean;
}

/** Something that can't be undone asks first, in its own place. */
export function Sure({ children, ask, yes, onYes, look = "quiet", isBusy = false }: Props) {
  const [isAsking, setIsAsking] = useState(false);
  if (!isAsking) return <button type="button" className={look} disabled={isBusy} onClick={() => setIsAsking(true)}>{children}</button>;
  return (
    <span className="sure">
      <span>{ask}</span>
      <button type="button" className={look} onClick={() => { setIsAsking(false); onYes(); }}>{yes}</button>
      <button type="button" className="quiet" autoFocus onClick={() => setIsAsking(false)}>Cancel</button>
    </span>
  );
}
