"use client";

import { useState } from "react";

/** Something that can't be undone asks first, in its own place. */
export function Sure({ children, ask, yes, onYes }: { children: string; ask: string; yes: string; onYes: () => void }) {
  const [isAsking, setIsAsking] = useState(false);
  if (!isAsking) return <button type="button" className="quiet" onClick={() => setIsAsking(true)}>{children}</button>;
  return (
    <span className="sure">
      <span>{ask}</span>
      <button type="button" className="quiet" onClick={() => { setIsAsking(false); onYes(); }}>{yes}</button>
      <button type="button" className="quiet" autoFocus onClick={() => setIsAsking(false)}>Cancel</button>
    </span>
  );
}
