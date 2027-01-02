"use client";

import Link from "next/link";
import { useContext, useState } from "react";
import { type Board, SPOTS } from "../../lib/board";
import type { Family } from "../../lib/family";
import type { Friends } from "../../lib/friends";
import type { Fours } from "../../lib/picture";
import { isManga, showsOf } from "../../lib/shelf";
import type { Show } from "../../lib/shows";
import { UP_NEXT } from "../../lib/watching";
import { useAccount } from "../account";
import { type AccountCopy, AccountCopyContext } from "../account-copy";
import { MyEverFour, useEver } from "../board/ever";
import { useCollection } from "../collection";
import type { ProfileReply } from "../api/profile/types";
import { type Villagers, YourVillagers } from "../connect/villagers";
import { ParentLink, YourKids } from "../family/family";
import { YourFriends } from "../friends/friends";
import { useFavorite } from "../favorite/use-favorite";
import { Player } from "../music/player";
import { AllTimeFavorite, Covers, type Lately, News, Rushmore } from "../profile/parts";
import { NameForm } from "../profile/name-form";
import { Share } from "../profile/share";
import { Held, Teen, VillageSwitch, WhileOff } from "../profile/switches";
import { usePickFour } from "../profile/use-pick-four";
import { FindHere, Finder } from "../search/find-here";
import { useMangaCollection } from "../manga/collection";
import { useInto, useListName } from "../side";
import { SiteNav } from "../site-nav";
import { type Undoable, UndoBar } from "../undo-bar";
import { STUCK, useSignOut } from "../use-sign-out";
import { splitWanted } from "../watch/split-wanted";
import { useEpisodes } from "../watch/use-episodes";
import { type Connection, Connections } from "./connect";
import { ProfileEditor } from "./editor";
import { MyMangaFour, MyReading } from "./my-manga";

const NEXT = 6;

/** Who can see them, and a way to show someone. */
function Sharing({ profile, isTeen, family, hasFriends, fours, mangaLeft }: { profile: ProfileReply; isTeen: boolean; family: Family; hasFriends: boolean; fours: Fours; mangaLeft: number }) {
  if (isTeen) return <><p className="sharing"><Teen parents={family.parents.map(({ role }) => role)} hasFriends={hasFriends} /></p>{!profile.isHeld && <ParentLink family={family} />}</>;
  if (profile.isHeld) return <p className="sharing"><Held /></p>;
  return (
    <div className="sharing">
      <VillageSwitch profile={profile} />
      {!profile.isPrivate && <Share profile={profile} fours={fours} mangaLeft={mangaLeft} />}
      {!profile.isListed && <p><WhileOff profile={profile} /></p>}
    </div>
  );
}

const Plus = () => <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1v14M1 8h14" stroke="currentColor" strokeWidth="3" /></svg>;

interface Props {
  copy: AccountCopy;
  /** Null until they've picked the name other people see. */
  profile: ProfileReply | null;
  /** What to suggest for it. */
  suggested: string;
  lately: Lately[];
  villagers: Villagers;
  family: Family;
  /** Only for someone under 18. */
  friends: Friends | null;
  /** Too young for the Village and Connect. */
  isTeen: boolean;
  listed: Show[];
  start: Board;
  ways: Connection[];
  /** Why connecting another sign-in didn't work, when someone comes back from trying. */
  error?: string;
}

/** Where people land after signing in: who they are, what's next, and what they did lately. */
export const Me = ({ copy, ...props }: Props) => <AccountCopyContext value={copy}><Mine {...props} /></AccountCopyContext>;

function Mine({ profile: savedProfile, suggested, lately, villagers, family, friends, isTeen, listed, start, ways, error }: Omit<Props, "copy">) {
  const collection = useCollection(listed, start);
  const { shows, board, watchList, watching, wanted, setWatch } = collection;
  const list = useListName();
  const manga = useMangaCollection();
  /** The switch in the account menu decides what's on here. */
  const into = useInto() ?? "anime";
  const isBoth = into === "both";
  const hasAnime = into !== "manga";
  const [last, setLast] = useState<Undoable | null>(null);
  const { favorite, ask, remove, dialog } = useFavorite(collection, setLast, true);
  const ever = useEver(shows, manga.shows, setLast);
  const four = usePickFour(collection);
  const left = SPOTS - board.four.length;
  /** For a picture of them. Only what they're into is in it. */
  const toPicture = (ones: Show[]) => ones.map(({ name, label, cover }) => ({ label, cover, isManga: isManga(name) }));
  const fours: Fours = {
    anime: toPicture(hasAnime ? showsOf(board.four, shows) : []),
    manga: toPicture(into !== "anime" ? showsOf(manga.board.four, manga.shows) : []),
    ever: toPicture(isBoth ? ever.shows : []),
  };
  const [isAdding, setIsAdding] = useState(false);
  const { upNext, upcoming } = splitWanted(wanted, useEpisodes(wanted.map(({ id }) => id)));
  const { email: emailNow, isBehind, profile: profileNow } = useAccount();
  const copy = useContext(AccountCopyContext);
  // The page comes with it, so the name is there before the account is.
  const profile = profileNow ?? savedProfile;
  const email = emailNow || copy?.email;
  /** "music" when they came to add that. */
  const [editing, setEditing] = useState<"all" | "music" | null>(null);
  const [isNaming, setIsNaming] = useState(false);
  /** Still setting up: no name yet, or nothing picked. How they sign in can wait until after that, and the menu can always sign them out. */
  const isNew = !profile || (shows.length + watchList.length + manga.shows.length + manga.reading.length + manga.wanted.length === 0);
  const { leave, isLeaving, isStuck } = useSignOut();

  return (
    <div className={`manga me ${hasAnime ? "" : "paper"}`}>
      <SiteNav />
      <main>
        <header>
          {!profile || isNaming ? (
            <NameForm autoFocus asksListing={!profile && !isTeen} name={profile?.name ?? suggested} onDone={() => setIsNaming(false)}>
              {!profile && isTeen && <p>Use any name you want. Only your friends and people in a club with you see it.</p>}
              {!profile && !isTeen && <p>Use any name you want, even one somebody else has.</p>}
            </NameForm>
          ) : (
            <>
              <h1>{profile.name}</h1>
              <button type="button" className="quiet" onClick={() => setIsNaming(true)}>Change name</button>
              {!isNew && <button type="button" className="quiet" onClick={() => setEditing("all")}>Edit profile</button>}
              {email && (
                <p className="signed-in">
                  Signed in as {email}
                  {/* An empty profile is often the wrong one: another Google account makes another profile. */}
                  {isNew && <button type="button" className="quiet" disabled={isLeaving} onClick={leave}>{isLeaving ? "Signing out…" : "Use another account"}</button>}
                  {isNew && <span role="status">{isStuck && STUCK}</span>}
                </p>
              )}
              <Sharing profile={profile} isTeen={isTeen} family={family} hasFriends={!!friends && friends.friends.length > 0} fours={fours} mangaLeft={isBoth ? SPOTS - manga.board.four.length : 0} />
            </>
          )}
        </header>

        {!isTeen && (!isNew || villagers.asks.length + villagers.connected.length + villagers.asked.length > 0) && <YourVillagers {...villagers} />}

        {friends && profile && !profile.isHeld && <YourFriends {...friends} roles={family.parents.map(({ role }) => role)} />}

        {family.kids.length > 0 && <YourKids kids={family.kids} />}

        {hasAnime && favorite && <AllTimeFavorite favorite={favorite} />}

        {isBoth && ever.shows.length > 0 && <MyEverFour {...ever} />}

        <div className={isBoth && ever.shows.length > 0 ? "duo" : undefined}>
        {hasAnime && <section aria-labelledby="four">
          <h2 id="four">Mt. Rushmore{isBoth && ": anime"}</h2>
          {board.four.length > 0 && <Rushmore shows={shows} board={board} />}
          {left > 0 && <>
            <p>{profile?.isListed && !isTeen && !profile.isHeld ? "Pick your four favorite anime, and people can find you in the Village." : "Your four favorite anime."}</p>
            <FindHere label={left === SPOTS ? "Pick your four" : `Pick ${left} more`} onClick={four.ask} />
          </>}
          {!isNew && shows.length > 0 && <Link href="/rankings" className="all">All your rankings</Link>}
        </section>}
        {into !== "anime" && <MyMangaFour collection={manga} isBoth={isBoth} />}
        </div>

        {/* What isn't there yet is one small button each, so an empty profile asks for one thing: the four. */}
        {((hasAnime && !favorite) || !board.music || (hasAnime && upNext.length === 0)) && (
          <div className="adds" role="group" aria-label="Add to your profile">
            {hasAnime && !favorite && <button type="button" onClick={() => ask()}><Plus />All-time favorite</button>}
            {!board.music && <button type="button" onClick={() => setEditing("music")}><Plus />Music</button>}
            {hasAnime && upNext.length === 0 && <button type="button" onClick={() => setIsAdding(true)}><Plus />Something to watch</button>}
          </div>
        )}

        {board.music && (
          <section aria-labelledby="music">
            <h2 id="music">Music</h2>
            <Player url={board.music} />
          </section>
        )}

        {hasAnime && watching.length > 0 && (
          <section aria-labelledby="now">
            <h2 id="now">Watching now</h2>
            <Covers anime={watching.slice(0, NEXT)} isMine />
            <Link href="/watch" className="all">Update your episodes</Link>
          </section>
        )}

        {hasAnime && upNext.length > 0 && (
          <section aria-labelledby="next">
            <h2 id="next">{UP_NEXT}{isBoth && ": anime"}</h2>
            <Covers anime={upNext.slice(0, NEXT)} isMine />
            <FindHere label="Add a show" onClick={() => setIsAdding(true)} />
            {upNext.length > NEXT && <Link href="/watch" className="all">Your whole {list}</Link>}
          </section>
        )}

        {hasAnime && upcoming.length > 0 && (
          <section aria-labelledby="upcoming">
            <h2 id="upcoming">Upcoming</h2>
            <Covers anime={upcoming.slice(0, NEXT).map(({ anime }) => anime)} isMine />
            {upcoming.length > NEXT && <Link href="/watch" className="all">Your whole {list}</Link>}
          </section>
        )}

        {into !== "anime" && <MyReading collection={manga} isBoth={isBoth} most={NEXT} />}

        {hasAnime && <News lately={lately} shows={shows} board={board} watch={watchList} isMine />}

        {ways.length > 0 && (!isNew || error) && <Connections ways={ways} error={error} />}

        <footer>
          <p role="status">
            {isStuck && !isNew ? STUCK : isBehind && "Your account can’t be reached right now. Your changes are safe here and will be sent later."}
          </p>
          {!isNew && <button type="button" className="quiet" disabled={isLeaving} onClick={leave}>{isLeaving ? "Signing out…" : "Sign out"}</button>}
        </footer>
      </main>
      {/* What's behind an open editor can't be reached, so then the way back is in there. */}
      {!editing && <UndoBar last={last} onDone={() => setLast(null)} />}
      {editing && (
        <ProfileEditor collection={collection} favorite={{ favorite, ask, remove }} onPick={four.ask} say={setLast} isForMusic={editing === "music"} hasAnime={hasAnime} {...(isBoth && { ever })} onClose={() => setEditing(null)}>
          <UndoBar last={last} onDone={() => setLast(null)} />
        </ProfileEditor>
      )}
      {dialog}
      {four.dialog}
      {ever.dialog}
      {isAdding && (
        <Finder
          to={`your ${list}`}
          onPick={(anime) => setLast({ text: `${anime.title} is on your ${list}.`, undo: setWatch(anime, true) })}
          onClose={() => setIsAdding(false)}
        />
      )}
    </div>
  );
}
