import Link from "next/link";
import { type ReactNode, useEffect, useRef } from "react";
import type { Asker } from "../../../lib/club";
import { profileHref } from "../../../lib/site";
import { Poster } from "../../board/poster";

interface Props {
  who: Asker;
  isMe: boolean;
  onClose: () => void;
  /** What the club knows about them, and what to do. */
  children: ReactNode;
}

/** Someone in the club or on their way in, without leaving the page. Only an open profile adds their Mt. Rushmore, so for everyone under 18 it's just what the club sees anyway. */
export function Who({ who: { name, handle, four, isFriend }, isMe, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} closedby="any" className="swap who-is" aria-labelledby="who-is" onClose={onClose}>
      <h2 id="who-is">{name}</h2>
      {children}
      {four && four.length > 0 && (
        <>
          <h3 id="who-four">{isMe ? "Your" : `${name}’s`} Mt. Rushmore</h3>
          <ul aria-labelledby="who-four">{four.map((show) => <li key={show.name}><span className="art"><Poster show={show} /></span><span className="name">{show.label}</span></li>)}</ul>
        </>
      )}
      {!four && !isMe && !isFriend && <p className="note">Their profile isn’t open to other people.</p>}
      <p className="do">
        {isMe ? <Link className="all" href="/me">Your profile</Link> : (four || isFriend) && <Link className="all" href={profileHref(handle)}>See their whole profile</Link>}
        <button type="button" className="quiet" onClick={() => dialog.current?.close()}>Close</button>
      </p>
    </dialog>
  );
}
