"use client";

import { animate, stagger } from "animejs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { type ClubPage, type ClubRequest, type ClubShow, clubHref, gradesHref, historyHref, inviteHref, type Member, MOST_TAKE, sayElsewhere, type Wish } from "../../../lib/club";
import { profileHref } from "../../../lib/site";
import { remember } from "../../anime/known";
import { calm } from "../../board/calm";
import { Poster } from "../../board/poster";
import { usePeek } from "../../browse/peek";
import { SiteNav } from "../../site-nav";
import { useIsHere } from "../../use-is-here";
import { Place } from "../../village/place";
import { GroupBoxes, LengthBoxes, readGroup, readLength, WhenBox } from "../meeting-boxes";
import { PickShow, posterOf, sayEpisodes, toAnime } from "../pick-show";
import { useChange } from "../use-change";
import { When } from "../when";
import { Rounds } from "./rounds";
import { useMine, useReveal } from "./use-live";
import { Watching } from "./watching";

type Change = ReturnType<typeof useChange>["change"];

const animeHref = (id: number) => `/anime?id=${id}&from=village`;

function ShowCover({ show }: { show: ClubShow }) {
  const peek = usePeek(toAnime(show), true);
  return (
    <>
      <Link className="cover art" href={animeHref(show.id)} aria-label={show.title} {...peek.trigger} {...peek.cover} onClick={() => { peek.close(); remember(toAnime(show)); }}>
        <Poster show={posterOf(show)} big />
      </Link>
      {peek.card}
    </>
  );
}

/** Copies the link friends join with. */
function Invite({ invite, isAlone }: { invite: string; isAlone: boolean }) {
  const [said, setSaid] = useState("");
  const [isShown, setIsShown] = useState(false);
  const href = () => location.origin + inviteHref(invite);
  const copy = () => navigator.clipboard.writeText(href()).then(() => setSaid("Copied. Send it to your friends."), () => setIsShown(true));
  return (
    <div className="invite">
      {isAlone && <p>A club needs people. Send your friends the link.</p>}
      <button type="button" className={isAlone ? "go" : "quiet"} onClick={() => void copy()}>Copy invite link</button>
      <span role="status">{said}</span>
      {isShown && <input readOnly value={href()} aria-label="Invite link" onFocus={(event) => event.currentTarget.select()} />}
    </div>
  );
}

/** Everyone in the club, and who has graded the show. */
function Crew({ club, change }: { club: ClubPage; change: Change }) {
  const { round: { show, meetsAt }, members, most, isHost, isOpen, isLatest } = club;
  const { live } = useMine(show);
  const isHere = useIsHere();
  /** When the meeting is for someone whose clock says something else. */
  const elsewhere = ({ isMe, zone }: Member) => (isHere && !isMe && zone && !isOpen ? sayElsewhere(new Date(meetsAt), zone) : null);
  return (
    <section aria-labelledby="crew">
      <h2 id="crew">The club</h2>
      <p className="count">{members.length} of {most} people</p>
      <ul className="crew">
        {members.map(live).map((member) => (
          <li key={member.handle}>
            <p className="who">
              {member.isPrivate ? <span className="name">{member.name}</span> : <Link className="name" href={profileHref(member.handle)}>{member.name}</Link>}
              {member.isMe && <span className="me-mark">You</span>}
              {member.isHost && members.length > 1 && <span className="tag">Runs it</span>}
              {elsewhere(member) && <span className="elsewhere">Meets {elsewhere(member)}</span>}
            </p>
            <p className="far">{member.place !== null && <Place place={member.place} />}{member.place === null && (member.hasGrade ? "Graded it" : "Hasn’t graded it yet")}{!isOpen && member.hasTake && <span>Take’s in</span>}</p>
            {isHost && isLatest && !member.isMe && (
              <Sure ask={`Take ${member.name} out?`} yes="Take them out" onYes={() => void change({ do: "remove", club: club.id, handle: member.handle })}>Take out</Sure>
            )}
          </li>
        ))}
      </ul>
      {isLatest && members.length < most && <Invite invite={club.invite} isAlone={members.length === 1} />}
    </section>
  );
}

/** Something that can't be undone asks first, in its own place. */
function Sure({ children, ask, yes, onYes }: { children: string; ask: string; yes: string; onYes: () => void }) {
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

/** What everyone thinks. Sealed until the meeting, so nobody spoils it or copies anyone. */
function Takes({ club, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  const { isOpen, round } = club;
  const { live } = useMine(round.show);
  const members = club.members.map(live);
  const mine = members.find(({ isMe }) => isMe)?.take ?? "";
  const [isWriting, setIsWriting] = useState(mine === "");
  const [text, setText] = useState(mine);
  const list = useRef<HTMLUListElement>(null);
  const wasOpen = useRef(isOpen);

  // They fly in only when the meeting starts while someone is looking.
  useEffect(() => {
    if (isOpen && !wasOpen.current && list.current && !calm()) animate(list.current.children, { x: [-60, 0], opacity: [0, 1], delay: stagger(90), duration: 420, ease: "outExpo" });
    wasOpen.current = isOpen;
  }, [isOpen]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (await change({ do: "take", club: club.id, round: round.id, text })) setIsWriting(text.trim() === "");
  };
  const said = members.filter(({ take, place, isMe }) => (take !== null || place !== null) && (isOpen || (isMe && take !== null)));

  return (
    <section aria-labelledby="takes">
      <h2 id="takes">{isOpen ? "Everyone’s takes" : "Your take"}</h2>
      <p>{!isOpen && "Write it when you’re done watching. Nobody sees it until the meeting starts."}</p>
      <ul className="takes" ref={list}>
        {said.map((member) => (
          <li key={member.handle}>
            {isOpen && <p className="who"><span className="name">{member.name}</span>{member.place !== null && <Place place={member.place} />}</p>}
            {member.take !== null && !(member.isMe && isWriting) && <blockquote>{member.take}</blockquote>}
            {member.isMe && !isWriting && <button type="button" className="quiet" onClick={() => setIsWriting(true)}>Change it</button>}
          </li>
        ))}
      </ul>
      {isWriting && (
        <form className="take" onSubmit={(event) => void save(event)}>
          <label><span className={isOpen ? undefined : "sr-only"}>Your take</span>
            <textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={MOST_TAKE} rows={4} placeholder="Best episode? Worst decision? Was it peak?" />
          </label>
          <button type="submit" className="go" disabled={isBusy || text.trim() === mine}>Save your take</button>
          {mine && <button type="button" className="quiet" onClick={() => { setText(mine); setIsWriting(false); }}>Cancel</button>}
        </form>
      )}
    </section>
  );
}

function WishRow({ wish, most, isBusy, onToggle, onPick }: { wish: Wish; most: number; isBusy: boolean; onToggle: () => void; onPick: (() => void) | null }) {
  const peek = usePeek(toAnime(wish), true);
  return (
    <li>
      <Link className="art" href={animeHref(wish.id)} aria-label={wish.title} {...peek.trigger} {...peek.cover} onClick={() => { peek.close(); remember(toAnime(wish)); }}><Poster show={posterOf(wish)} /></Link>
      {peek.card}
      <div>
        <p className="name">{wish.title}</p>
        <p className="count">{[sayEpisodes(wish.episodes), `${wish.count} of ${most} want${wish.count === 1 ? "s" : ""} it`].filter(Boolean).join(", ")}</p>
        <p className="do">
          <button type="button" className="vote" aria-pressed={wish.isMine} disabled={isBusy} onClick={onToggle}>{wish.isMine ? "You want this" : "I want this"}</button>
          {onPick && <button type="button" className="go" disabled={isBusy} onClick={onPick}>Watch this next</button>}
        </p>
      </div>
    </li>
  );
}

/** What to watch next. Everyone puts shows up and votes, and once the meeting has started the one who runs the club picks. */
function Next({ club, shows, change, isBusy }: { club: ClubPage; shows: ClubShow[]; change: Change; isBusy: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const isHere = useIsHere();
  const watched = new Set([club.round, ...club.others].map(({ show }) => show.id));
  const canPick = club.isHost && club.isOpen;
  const pick = (show: ClubShow) => {
    if (form.current?.reportValidity()) void change({ do: "pick", club: club.id, show, ...readLength(form.current) });
  };
  const toggle = ({ count: _, isMine, ...show }: Wish): ClubRequest => (isMine ? { do: "unwish", club: club.id, anime: show.id } : { do: "wish", club: club.id, show });
  return (
    <section aria-labelledby="next">
      <h2 id="next">What’s next?</h2>
      <p>{!canPick ? "Put shows up and vote for the ones you want." : club.wishes.length > 0 ? "Pick the next show from what the club wants." : "Put a show up, then pick it for next time."}</p>
      {canPick && isHere && club.wishes.length > 0 && <form ref={form} className="boxes" onSubmit={(event) => event.preventDefault()}><LengthBoxes label="How long do you get for the next one?" days={club.days} last={new Date(club.round.meetsAt)} /></form>}
      {club.wishes.length > 0 && (
        <ul className="wishes">
          {club.wishes.map((wish) => <WishRow key={wish.id} wish={wish} most={club.members.length} isBusy={isBusy} onToggle={() => void change(toggle(wish))} onPick={canPick ? () => pick(wish) : null} />)}
        </ul>
      )}
      <PickShow
        title="One season shows"
        shows={shows.filter(({ id }) => !watched.has(id) && !club.wishes.some((wish) => wish.id === id))}
        picked={[]}
        isBusy={isBusy}
        onPick={(show) => void change({ do: "wish", club: club.id, show })}
      />
    </section>
  );
}

/** Moving the meeting, who can join, the video link, and another show while nobody has written about this one. */
function Plans({ club, shows, change, isBusy }: { club: ClubPage; shows: ClubShow[]; change: Change; isBusy: boolean }) {
  const isHere = useIsHere();
  const [isEditing, setIsEditing] = useState(false);
  if (!isHere) return null;
  if (!isEditing) return <button type="button" className="quiet" onClick={() => setIsEditing(true)}>Change the plan</button>;
  const { show, meetsAt } = club.round;
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const when = new FormData(form).get("when");
    if (await change({ do: "plan", club: club.id, meetsAt: when ? new Date(String(when)).toISOString() : null, ...readGroup(form) })) setIsEditing(false);
  };
  return (
    <form className="plans" onSubmit={(event) => void save(event)}>
      <div className="boxes">
        {!club.isOpen && <WhenBox first={new Date(meetsAt)} />}
        <GroupBoxes isPublic={club.isPublic} most={club.most} video={club.video ?? ""} />
      </div>
      <button type="submit" className="go" disabled={isBusy}>Save</button>
      <button type="button" className="quiet" onClick={() => setIsEditing(false)}>Cancel</button>
      {!club.isOpen && !club.members.some(({ hasTake }) => hasTake) && (
        <PickShow title="Or watch something else" shows={shows.filter(({ id }) => id !== show.id)} picked={[]} isBusy={isBusy} onPick={(next) => void change({ do: "pick", club: club.id, show: next, meetsAt, days: club.days }).then((id) => id && setIsEditing(false))} />
      )}
    </form>
  );
}

const SOON_MS = 86_400_000;
const MOST_SHOWN = 6;

export function Club({ club, shows }: { club: ClubPage; shows: ClubShow[] }) {
  const router = useRouter();
  const { change, isBusy, problem } = useChange();
  const { round: { show, meetsAt }, isOpen, isLatest, video } = club;
  useReveal(club);

  // Opens the takes when the meeting starts, and shows what the others did since this page was last looked at.
  useEffect(() => {
    const ms = new Date(meetsAt).getTime() - Date.now();
    const timer = !isOpen && ms < SOON_MS ? setTimeout(() => router.refresh(), Math.max(0, ms) + 1000) : undefined;
    const whenSeen = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", whenSeen);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", whenSeen);
    };
  }, [meetsAt, isOpen, router]);

  const leave = async () => {
    if ((await change({ do: "leave", club: club.id })) === null) router.push("/village");
  };

  return (
    <div className="manga village club">
      <SiteNav />
      <main>
        <Link className="all" href={isLatest ? "/village" : clubHref(club.id)} transitionTypes={["back"]}>{isLatest ? "Back to the Village" : `Back to ${club.name}`}</Link>
        <div className="round">
          <ShowCover show={show} />
          <div className="words">
            <h1 data-long={club.name.length > 18 || undefined}>{club.name}</h1>
            <p className="kicker">{!isLatest ? "You watched" : isOpen ? "Time to talk about" : "Now watching"}</p>
            <p className="title">{show.title}</p>
            <dl>
              <div><dt>Meeting</dt><dd><When at={meetsAt} isMine /></dd></div>
              {isLatest && !isOpen && video !== "" && <div><dt>Video call</dt><dd>The link shows up here when it’s time</dd></div>}
              {isLatest && <div><dt>Who’s in</dt><dd>{club.isPublic ? "Open, anyone can join" : "Private, invite only"}</dd></div>}
            </dl>
            {isLatest && isOpen && video && <p className="call"><a className="go" href={video} target="_blank" rel="noopener noreferrer nofollow">Join the video call</a></p>}
            <Watching show={show} meetsAt={meetsAt} />
            <p><Link className="all" href={gradesHref(club.id, isLatest ? undefined : club.round.id)}>See the club’s grades</Link></p>
            {isLatest && club.isHost && <Plans club={club} shows={shows} change={change} isBusy={isBusy} />}
          </div>
        </div>
        <p className="problem" role="alert">{problem}</p>
        {isOpen && <Takes club={club} change={change} isBusy={isBusy} />}
        <Crew club={club} change={change} />
        {!isOpen && <Takes club={club} change={change} isBusy={isBusy} />}
        {isLatest && <Next club={club} shows={shows} change={change} isBusy={isBusy} />}
        {club.others.length > 0 && isLatest && <Rounds title="What you’ve watched" rounds={club.others.slice(0, MOST_SHOWN)} hrefOf={(id) => `${clubHref(club.id)}?round=${id}`} all={historyHref(club.id)} />}
        {isLatest && (
          <p className="leave">
            <Sure ask={club.members.length === 1 ? "You’re the last one, so this deletes the club." : "You’ll need a new invite to come back."} yes={club.members.length === 1 ? "Delete the club" : "Leave"} onYes={() => void leave()}>Leave this club</Sure>
          </p>
        )}
      </main>
    </div>
  );
}
