"use client";

import "./blocked.css";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { ModerateRequest } from "../api/moderate/types";
import { useBusy } from "../click-feedback";

export interface Standing {
  name: string;
  handle: string;
  /** Null when they aren't blocked. */
  blockedId: string | null;
}

/** Sends it, then shows the page as it is now. */
function useModerate() {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [isLoading, startLoading] = useTransition();
  const [hasFailed, setHasFailed] = useState(false);
  const isBusy = isSending || isLoading;
  useBusy(isBusy);

  const send = async (request: ModerateRequest, next?: string) => {
    if (isBusy) return;
    setIsSending(true);
    setHasFailed(false);
    const isDone = await fetch("/api/moderate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request) }).then(({ ok }) => ok, () => false);
    setIsSending(false);
    setHasFailed(!isDone);
    if (isDone) startLoading(() => (next ? router.push(next) : router.refresh()));
  };
  return { send, isBusy, problem: <span role="status">{hasFailed && "That didn’t work. Try again."}</span> };
}

/** Blocking someone, which can be taken back, and deleting them, which can't. */
export function Moderate({ name, handle, blockedId, isInList = false }: Standing & { isInList?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { send, isBusy, problem } = useModerate();
  return (
    <div className="moderate" role="group" aria-label={`Block or delete ${name}`}>
      {!isInList && blockedId && <p>{name} is blocked. They can’t sign in, and only you can see this profile.</p>}
      {blockedId
        ? <button type="button" className="quiet" aria-disabled={isBusy} onClick={() => void send({ action: "unblock", id: blockedId })}>Unblock</button>
        : <button type="button" className="quiet" aria-disabled={isBusy} onClick={() => void send({ action: "block", handle })}>Block</button>}
      <button type="button" className="quiet" aria-disabled={isBusy} onClick={() => dialog.current?.showModal()}>Delete account</button>
      {problem}
      <dialog ref={dialog} closedby="any" className="swap" aria-labelledby={`delete-${handle}`}>
        <h2 id={`delete-${handle}`}>Delete {name}?</h2>
        <p>Their profile, rankings and watch list are gone for good. They can’t sign up again with the same email or account.</p>
        <div className="actions">
          <button type="button" autoFocus onClick={() => dialog.current?.close()}>Keep the account</button>
          <button type="button" className="go" onClick={() => { dialog.current?.close(); void send({ action: "delete", handle }, "/blocked"); }}>Delete for good</button>
        </div>
      </dialog>
    </div>
  );
}

/** For someone whose account is gone already. */
export function LetBack({ id }: { id: string }) {
  const { send, isBusy, problem } = useModerate();
  return (
    <div className="moderate">
      <p>Account deleted</p>
      <button type="button" className="quiet" aria-disabled={isBusy} onClick={() => void send({ action: "unblock", id })}>Let them sign up again</button>
      {problem}
    </div>
  );
}
