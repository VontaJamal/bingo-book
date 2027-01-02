"use client";

import { useModerate } from "../blocked/moderate";

/** What the owner can do about a report. Each one also takes it off the page. */
export function Settle({ id, kind, hasEnded }: { id: string; kind: "take" | "person" | "club"; hasEnded: boolean }) {
  const { send, isBusy, problem } = useModerate();
  return (
    <div className="moderate">
      {kind === "take" && <button type="button" className="quiet" aria-disabled={isBusy} onClick={() => void send({ action: "take down", id })}>Delete what they wrote</button>}
      {kind === "club" && !hasEnded && <button type="button" className="quiet" aria-disabled={isBusy} onClick={() => void send({ action: "end club", id })}>End the club</button>}
      <button type="button" className="quiet" aria-disabled={isBusy} onClick={() => void send({ action: "done", id })}>Done, take it off this list</button>
      {problem}
    </div>
  );
}
