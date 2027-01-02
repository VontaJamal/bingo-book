import Link from "next/link";
import { useState } from "react";
import type { Offer } from "../../lib/connection";
import { VILLAGE_AGE } from "../../lib/age";
import { Held } from "../profile/switches";
import { useConnect } from "./use-connect";

/** Connecting with someone, on their profile. Both have to want it. */
export function Connect({ name, handle, offer: before }: { name: string; handle: string; offer: Offer }) {
  const { tie, isBusy, hasFailed, send } = useConnect(handle);
  const [isLeaving, setIsLeaving] = useState(false);
  const offer = tie ?? before;
  const go = (isOn: boolean) => {
    setIsLeaving(false);
    void send(isOn);
  };
  if (offer === "closed") return null;
  return (
    <div className="connect">
      {offer === "out" && <Link className="go" href="/sign-in">Sign in to connect</Link>}
      {offer === "nameless" && <Link className="go" href="/me">Pick a name to connect</Link>}
      {offer === "hidden" && <p>Your profile is private, so you can’t connect yet. <Link href="/me">Change that on your profile</Link></p>}
      {offer === "teen" && <p>You can connect with people when you’re {VILLAGE_AGE}.</p>}
      {offer === "held" && <p><Held /></p>}
      {offer === "none" && <button type="button" className="go" disabled={isBusy} onClick={() => go(true)}>Connect</button>}
      {offer === "asked" && <>
        <p>You asked to connect. It’s up to {name} now.</p>
        <button type="button" className="quiet" disabled={isBusy} onClick={() => go(false)}>Take it back</button>
      </>}
      {offer === "asks" && <>
        <p>{name} wants to connect with you.</p>
        <button type="button" className="go" disabled={isBusy} onClick={() => go(true)}>Connect</button>
        <button type="button" className="quiet" disabled={isBusy} onClick={() => go(false)}>No thanks</button>
      </>}
      {offer === "connected" && (isLeaving ? <>
        <p>Stop being connected? {name} can’t ask you again, but you can ask them.</p>
        <button type="button" className="go" disabled={isBusy} onClick={() => go(false)}>Disconnect</button>
        <button type="button" className="quiet" onClick={() => setIsLeaving(false)}>Stay connected</button>
      </> : <>
        <p>You’re connected.</p>
        <button type="button" className="quiet" disabled={isBusy} onClick={() => setIsLeaving(true)}>Disconnect</button>
      </>)}
      <span role="status">{hasFailed && "That didn’t save. Try again."}</span>
    </div>
  );
}
