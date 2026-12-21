"use client";

import Link from "next/link";
import { type FormEvent, type ReactNode, useState } from "react";
import type { Board } from "../../lib/board";
import { profileHref } from "../../lib/site";
import type { Show } from "../../lib/shows";
import { signOut, useAccount } from "../account";
import { useCollection } from "../collection";
import type { ProfileReply, ProfileRequest } from "../api/profile/types";
import { Covers, type Lately, News, Rushmore } from "../profile/parts";
import { SiteNav } from "../site-nav";

const NEXT = 6;

/** Saves to the profile, or answers null when that didn't work. */
async function change(body: ProfileRequest): Promise<ProfileReply | null> {
  const response = await fetch("/api/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  return response?.ok ? ((await response.json()) as ProfileReply) : null;
}

function NameForm({ name, onDone, children }: { name: string; onDone: (profile: ProfileReply) => void; children?: ReactNode }) {
  const [typed, setTyped] = useState(name);
  const [hasFailed, setHasFailed] = useState(false);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const saved = await change({ name: typed.trim() });
    if (saved) onDone(saved);
    else setHasFailed(true);
  };
  return (
    <form className="naming" onSubmit={save}>
      <label>
        What should we call you?
        <input value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={40} pattern=".*\S.*" autoComplete="nickname" autoFocus required />
      </label>
      <button type="submit">Save</button>
      {children}
      {hasFailed && <p role="alert">That didn’t save. Try again.</p>}
    </form>
  );
}

/** The link to someone's profile, and who can open it. */
function Sharing({ profile, onChange }: { profile: ProfileReply; onChange: (profile: ProfileReply) => void }) {
  const [said, setSaid] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const href = profileHref(profile.handle);

  const copy = () =>
    navigator.clipboard.writeText(location.origin + href).then(
      () => setSaid("Copied."),
      () => setSaid(`Copy it from here: ${location.origin}${href}`),
    );
  const setPrivate = async (isPrivate: boolean) => {
    setIsBusy(true);
    const saved = await change({ isPrivate });
    setIsBusy(false);
    if (saved) onChange(saved);
    setSaid(saved ? "" : "That didn’t save. Try again.");
  };

  return (
    <div className="sharing">
      <p>
        {profile.isPrivate ? "Only you can see your profile." : "Anyone with the link can see your rankings and what you want to watch."}{" "}
        <Link href={href}>See it</Link>
      </p>
      <div>
        {!profile.isPrivate && <button type="button" className="go" onClick={() => void copy()}>Copy link</button>}
        <label>
          <input type="checkbox" role="switch" checked={profile.isPrivate} disabled={isBusy} onChange={(event) => void setPrivate(event.target.checked)} />
          Private
        </label>
        <span role="status">{said}</span>
      </div>
    </div>
  );
}

interface Props {
  /** Null until they've picked the name other people see. */
  profile: ProfileReply | null;
  /** What to suggest for it. */
  suggested: string;
  lately: Lately[];
  listed: Show[];
  start: Board;
}

/** Where people land after signing in: who they are, what's next, and what they did lately. */
export function Me({ profile: savedProfile, suggested, lately, listed, start }: Props) {
  const { shows, board, watchList } = useCollection(listed, start);
  const { status, email, isBehind } = useAccount();
  const [profile, setProfile] = useState(savedProfile);
  const [isNaming, setIsNaming] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isStuck, setIsStuck] = useState(false);

  const leave = async () => {
    setIsLeaving(true);
    setIsStuck(false);
    if (await signOut()) location.assign("/");
    else {
      setIsLeaving(false);
      setIsStuck(true);
    }
  };

  return (
    <div className="manga me">
      <SiteNav />
      <main>
        <header>
          {!profile || isNaming ? (
            <NameForm name={profile?.name ?? suggested} onDone={(next) => { setProfile(next); setIsNaming(false); }}>
              {!profile && <p>This is the name people see. Your profile gets a link anyone can open, and you can make it private.</p>}
            </NameForm>
          ) : (
            <>
              <h1>{profile.name}</h1>
              <button type="button" className="quiet" onClick={() => setIsNaming(true)}>Change name</button>
              <Sharing profile={profile} onChange={setProfile} />
            </>
          )}
        </header>

        <section aria-labelledby="next">
          <h2 id="next">Up next</h2>
          {watchList.length === 0 ? (
            <p>Nothing on your watch list yet. <Link href="/discover">Find something on Discover</Link></p>
          ) : (
            <>
              <Covers anime={watchList.slice(0, NEXT)} isMine />
              {watchList.length > NEXT && <Link href="/watch" className="all">Your whole watch list</Link>}
            </>
          )}
        </section>

        <section aria-labelledby="four">
          <h2 id="four">Mt. Rushmore</h2>
          {board.four.length === 0 ? (
            <p>Your best four go here. <Link href={shows.length > 0 ? "/" : "/pick"}>{shows.length > 0 ? "Pick them from your rankings" : "Add shows you’ve seen"}</Link></p>
          ) : (
            <>
              <Rushmore shows={shows} board={board} />
              <Link href="/" className="all">All your rankings</Link>
            </>
          )}
        </section>

        <News lately={lately} shows={shows} board={board} watch={watchList} isMine />

        <footer>
          <p role="status">
            {isStuck
              ? "You’re still signed in, because your last changes haven’t reached your account. Check your connection and try again."
              : isBehind ? "Your account can’t be reached right now. Your changes are safe here and will be sent later."
              : status === "in" && email && `Signed in as ${email}`}
          </p>
          <button type="button" className="quiet" disabled={isLeaving} onClick={() => void leave()}>Sign out</button>
        </footer>
      </main>
    </div>
  );
}
