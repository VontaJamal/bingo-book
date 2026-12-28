"use client";

import Link from "next/link";
import { type FormEvent, type ReactNode, useState } from "react";
import { type Board, SPOTS } from "../../lib/board";
import { profileHref } from "../../lib/site";
import type { Show } from "../../lib/shows";
import { UP_NEXT } from "../../lib/watching";
import { changeProfile, useAccount } from "../account";
import { useBusy } from "../click-feedback";
import { useCollection } from "../collection";
import type { ProfileReply } from "../api/profile/types";
import { useFavorite } from "../favorite/use-favorite";
import { AllTimeFavorite, Covers, type Lately, News, Rushmore } from "../profile/parts";
import { FinishFour, ListedSwitch, PrivateSwitch } from "../profile/switches";
import { YourId } from "../profile/your-id";
import { FindHere, Finder } from "../search/find-here";
import { SiteNav } from "../site-nav";
import { type Undoable, UndoBar } from "../undo-bar";
import { STUCK, useSignOut } from "../use-sign-out";
import { splitWanted } from "../watch/split-wanted";
import { useEpisodes } from "../watch/use-episodes";
import { type Connection, Connections } from "./connect";
import { usePickFour } from "./use-pick-four";

const NEXT = 6;

/** Naming yourself. The first time, `asksListing` also asks whether people can find you, with neither answer picked for them. */
function NameForm({ name, onDone, asksListing = false, children }: { name: string; onDone: () => void; asksListing?: boolean; children?: ReactNode }) {
  const [typed, setTyped] = useState(name);
  const [hasFailed, setHasFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  useBusy(isSaving);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    const listed = new FormData(event.currentTarget).get("listed");
    setIsSaving(true);
    setHasFailed(false);
    const isSaved = await changeProfile({ name: typed.trim(), ...(listed !== null && { isListed: listed === "yes" }) });
    setIsSaving(false);
    if (isSaved) onDone();
    else setHasFailed(true);
  };
  return (
    <form className="naming" onSubmit={save}>
      <label>
        What should we call you?
        <input value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={40} pattern=".*\S.*" autoComplete="nickname" autoFocus required />
      </label>
      {asksListing && (
        <fieldset>
          <legend>Want other fans to find you?</legend>
          <p id="what-village">The Village is a page where people find others who like the same anime. If you join, anyone online can see your name, rankings and watch list. You can leave any time.</p>
          <label><input type="radio" name="listed" value="yes" required aria-describedby="what-village" />Yes, add me to the Village</label>
          <label><input type="radio" name="listed" value="no" required />No, only people I give my ID or link to</label>
        </fieldset>
      )}
      <button type="submit" aria-disabled={isSaving}>{isSaving ? "Saving…" : "Save"}</button>
      {children}
      {hasFailed && <p role="alert">That didn’t save. Try again.</p>}
    </form>
  );
}

/** The link to someone's profile, and who can open it. */
function Sharing({ profile, four, hasShows, onPickFour }: { profile: ProfileReply; four: string[]; hasShows: boolean; onPickFour: () => void }) {
  const [said, setSaid] = useState("");
  const href = profileHref(profile.handle);
  const isWaiting = profile.isListed && four.length < SPOTS;

  const copy = () =>
    navigator.clipboard.writeText(location.origin + href).then(
      () => setSaid("Copied."),
      () => setSaid(`Copy it from here: ${location.origin}${href}`),
    );

  return (
    <div className="sharing">
      <p>
        {profile.isPrivate ? "Only you can see your profile." : profile.isListed && !isWaiting ? "Anyone can find you in the Village and see your rankings, what you’re watching and what you want to watch." : "Anyone with your ID or link can see your rankings, what you’re watching and what you want to watch."}{" "}
        <Link href={href}>See it</Link>
      </p>
      {!profile.isPrivate && <YourId code={profile.code} />}
      {isWaiting && <p><FinishFour four={four} hasShows={hasShows} onPick={onPickFour} /></p>}
      <div>
        {!profile.isPrivate && <button type="button" className="go" onClick={() => void copy()}>Copy link</button>}
        {!profile.isPrivate && <ListedSwitch isListed={profile.isListed} />}
        <PrivateSwitch isPrivate={profile.isPrivate} />
        <span role="status">{said}</span>
      </div>
      {!profile.isPrivate && !profile.isListed && <p className="hint"><Link href="/village">The Village</Link> is where people find others who like the same anime. Turn it on and anyone can find your profile there.</p>}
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
  ways: Connection[];
  /** Why connecting another sign-in didn't work, when someone comes back from trying. */
  error?: string;
}

/** Where people land after signing in: who they are, what's next, and what they did lately. */
export function Me({ profile: savedProfile, suggested, lately, listed, start, ways, error }: Props) {
  const collection = useCollection(listed, start);
  const { shows, board, watchList, watching, wanted, setWatch } = collection;
  const [last, setLast] = useState<Undoable | null>(null);
  const { favorite, ask, remove, dialog } = useFavorite(collection, setLast, true);
  const four = usePickFour(collection, setLast);
  const left = SPOTS - board.four.length;
  const [isAdding, setIsAdding] = useState(false);
  const { upNext, upcoming } = splitWanted(wanted, useEpisodes(wanted.map(({ id }) => id)));
  const { status, email, isBehind, profile: profileNow } = useAccount();
  // The page comes with it, so the name is there before the account is.
  const profile = profileNow ?? savedProfile;
  const [isNaming, setIsNaming] = useState(false);
  /** Still setting up: no name yet, or nothing picked. How they sign in can wait until after that, and the menu can always sign them out. */
  const isNew = !profile || (shows.length === 0 && watchList.length === 0);
  const { leave, isLeaving, isStuck } = useSignOut();

  return (
    <div className="manga me">
      <SiteNav />
      <main>
        <header>
          {!profile || isNaming ? (
            <NameForm asksListing={!profile} name={profile?.name ?? suggested} onDone={() => setIsNaming(false)}>
              {!profile && <p>Use any name you want, even one somebody else has. You also get an ID that’s only yours, to give your friends.</p>}
            </NameForm>
          ) : (
            <>
              <h1>{profile.name}</h1>
              <button type="button" className="quiet" onClick={() => setIsNaming(true)}>Change name</button>
              <Sharing profile={profile} four={board.four} hasShows={shows.length > 0} onPickFour={four.ask} />
            </>
          )}
        </header>

        <section aria-labelledby="favorite">
          <h2 id="favorite">All-time favorite</h2>
          {favorite ? (
            <AllTimeFavorite favorite={favorite}>
              <div className="actions">
                <button type="button" className="quiet" onClick={() => ask(favorite.show)}>{favorite.why ? "Change why" : "Say why it’s the best"}</button>
                <button type="button" className="quiet" onClick={() => ask()}>Pick another</button>
                <button type="button" className="quiet" onClick={remove}>Take it off</button>
              </div>
            </AllTimeFavorite>
          ) : (
            <>
              <p>The one anime you’d put above every other.</p>
              <FindHere label="Search any anime" onClick={() => ask()} />
            </>
          )}
        </section>

        <section aria-labelledby="four">
          <h2 id="four">Mt. Rushmore</h2>
          {board.four.length === 0 ? <p>Your best four go here.</p> : <Rushmore shows={shows} board={board} />}
          {left > 0 && <FindHere label={left === SPOTS ? "Pick your four" : `Pick ${left} more`} onClick={four.ask} />}
          {!isNew && shows.length > 0 && <Link href="/rankings" className="all">All your rankings</Link>}
        </section>

        {watching.length > 0 && (
          <section aria-labelledby="now">
            <h2 id="now">Watching now</h2>
            <Covers anime={watching.slice(0, NEXT)} isMine />
            <Link href="/watch" className="all">Update your episodes</Link>
          </section>
        )}

        <section aria-labelledby="next">
          <h2 id="next">{UP_NEXT}</h2>
          {upNext.length === 0 ? <p>What do you want to watch?</p> : <Covers anime={upNext.slice(0, NEXT)} isMine />}
          <FindHere label="Add a show" onClick={() => setIsAdding(true)} />
          {upNext.length > NEXT && <Link href="/watch" className="all">Your whole watch list</Link>}
        </section>

        {upcoming.length > 0 && (
          <section aria-labelledby="upcoming">
            <h2 id="upcoming">Upcoming</h2>
            <Covers anime={upcoming.slice(0, NEXT).map(({ anime }) => anime)} isMine />
            {upcoming.length > NEXT && <Link href="/watch" className="all">Your whole watch list</Link>}
          </section>
        )}

        <News lately={lately} shows={shows} board={board} watch={watchList} isMine />

        {ways.length > 0 && (!isNew || error) && <Connections ways={ways} error={error} />}

        <footer>
          <p role="status">
            {isStuck
              ? STUCK
              : isBehind ? "Your account can’t be reached right now. Your changes are safe here and will be sent later."
              : !isNew && status === "in" && email && `Signed in as ${email}`}
          </p>
          {!isNew && <button type="button" className="quiet" disabled={isLeaving} onClick={leave}>{isLeaving ? "Signing out…" : "Sign out"}</button>}
        </footer>
      </main>
      <UndoBar last={last} onDone={() => setLast(null)} />
      {dialog}
      {four.dialog}
      {isAdding && (
        <Finder
          to="your watch list"
          onPick={(anime) => setLast({ text: `${anime.title} is on your watch list.`, undo: setWatch(anime, true) })}
          onClose={() => setIsAdding(false)}
        />
      )}
    </div>
  );
}
