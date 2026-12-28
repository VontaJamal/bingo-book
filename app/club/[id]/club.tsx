"use client";

import { animate, stagger } from "animejs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { type ClubPage, type ClubRequest, type ClubShow, clubHref, gradesHref, historyHref, inviteHref, type Member, MOST_TAKE, type Wish } from "../../../lib/club";
import { ADVICE, problemIn } from "../../../lib/words";
import { remember } from "../../anime/known";
import { calm } from "../../board/calm";
import { Poster } from "../../board/poster";
import { usePeek } from "../../browse/peek";
import { SiteNav } from "../../site-nav";
import { useIsHere } from "../../use-is-here";
import { Place } from "../../village/place";
import { PickShow, posterOf, sayEpisodes, toAnime } from "../pick-show";
import { EndBox, LengthBoxes, MostBox, readEnd, readLength } from "../plan-boxes";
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

/** The link to ask with, only for the one who runs the club. */
function Invite({ club: { id, invite, members }, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  const [said, setSaid] = useState("");
  const [isShown, setIsShown] = useState(false);
  const isAlone = members.length === 1;
  const renew = () => { setSaid(""); setIsShown(false); void change({ do: "invite", club: id }); };
  if (!invite) {
    return (
      <div className="invite">
        <p>There’s no invite link right now.</p>
        <button type="button" className={isAlone ? "go" : "quiet"} disabled={isBusy} onClick={renew}>Make an invite link</button>
      </div>
    );
  }
  const href = () => location.origin + inviteHref(invite.key);
  const copy = () => navigator.clipboard.writeText(href()).then(() => setSaid("Copied. Send it to someone you know."), () => setIsShown(true));
  return (
    <div className="invite">
      {isAlone && <p>A club needs people. Send your friends or family the link.</p>}
      <button type="button" className={isAlone ? "go" : "quiet"} onClick={() => void copy()}>Copy invite link</button>
      <button type="button" className="quiet" disabled={isBusy} onClick={renew}>Make a new link</button>
      <span role="status">{said}</span>
      {isShown && <input readOnly value={href()} aria-label="Invite link" onFocus={(event) => event.currentTarget.select()} />}
      <p className="count">Whoever has the link still needs your yes. It works until <When at={invite.endsAt} />, and a new link stops the old one.</p>
    </div>
  );
}

/** Who wants in. Nobody is in the club before the one who runs it says yes. */
function Asks({ club: { id, asks }, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  return (
    <section aria-labelledby="asks" className="asks">
      <h2 id="asks">{asks.length === 1 ? "Someone wants to join" : `${asks.length} people want to join`}</h2>
      <p>Only say yes to people you know. Names can be made up, so check with them first.</p>
      <ul className="crew">
        {asks.map(({ name, handle }) => (
          <li key={handle}>
            <p className="who"><span className="name">{name}</span></p>
            <p className="do">
              <button type="button" className="go" disabled={isBusy} aria-label={`Let ${name} in`} onClick={() => void change({ do: "answer", club: id, handle, isYes: true })}>Let them in</button>
              <button type="button" className="quiet" disabled={isBusy} aria-label={`Say no to ${name}`} onClick={() => void change({ do: "answer", club: id, handle, isYes: false })}>No</button>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Everyone in the club, and who has graded the show. */
function Crew({ club, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  const { round: { show }, members, most, isHost, isOpen, isLatest } = club;
  const { live } = useMine(show);
  return (
    <section aria-labelledby="crew">
      <h2 id="crew">The club</h2>
      <p className="count">{members.length} of {most} people</p>
      <ul className="crew">
        {members.map(live).map((member) => (
          <li key={member.handle}>
            <p className="who">
              <span className="name">{member.name}</span>
              {member.isMe && <span className="me-mark">You</span>}
              {member.isHost && <span className="tag">Runs it</span>}
            </p>
            <p className="far">{member.place !== null && <Place place={member.place} />}{member.place === null && (member.hasGrade ? "Graded it" : "Hasn’t graded it yet")}{!isOpen && member.hasTake && <span>Take’s in</span>}</p>
            {isHost && isLatest && !member.isMe && (
              <Sure ask={`Take ${member.name} out?`} yes="Take them out" onYes={() => void change({ do: "remove", club: club.id, handle: member.handle })}>Take out</Sure>
            )}
          </li>
        ))}
      </ul>
      {isLatest && isHost && members.length < most && <Invite club={club} change={change} isBusy={isBusy} />}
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

/** One take for each person, with no way to answer it. Sealed until the time is up, so nobody spoils it or copies anyone. The one who runs the club can take one down. */
function Takes({ club, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  const { isOpen, isHost, round } = club;
  const { live } = useMine(round.show);
  const members = club.members.map(live);
  const me = members.find(({ isMe }) => isMe);
  const mine = me?.take ?? "";
  const [isWriting, setIsWriting] = useState(mine === "");
  const [text, setText] = useState(mine);
  const [advice, setAdvice] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const wasOpen = useRef(isOpen);

  // They fly in only when the time is up while someone is looking.
  useEffect(() => {
    if (isOpen && !wasOpen.current && list.current && !calm()) animate(list.current.children, { x: [-60, 0], opacity: [0, 1], delay: stagger(90), duration: 420, ease: "outExpo" });
    wasOpen.current = isOpen;
  }, [isOpen]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const problem = problemIn(text);
    setAdvice(problem ? ADVICE[problem] : "");
    if (problem) return box.current?.focus();
    if (await change({ do: "take", club: club.id, round: round.id, text })) setIsWriting(text.trim() === "");
  };
  const said = members.filter(({ take, place, isMe }) => (take !== null || place !== null) && (isOpen || (isMe && take !== null)));

  return (
    <section aria-labelledby="takes">
      <h2 id="takes">{isOpen ? "Everyone’s takes" : "Your take"}</h2>
      <p>{!isOpen && !me?.isTakenDown && "Write it when you’re done watching. Nobody sees it until the time is up, and then the whole club does."}</p>
      <ul className="takes" ref={list}>
        {said.map((member) => (
          <li key={member.handle}>
            {isOpen && <p className="who"><span className="name">{member.name}</span>{member.place !== null && <Place place={member.place} />}</p>}
            {member.take !== null && !(member.isMe && isWriting) && <blockquote>{member.take}</blockquote>}
            {member.isMe && member.take !== null && !isWriting && <button type="button" className="quiet" onClick={() => { setText(mine); setIsWriting(true); }}>Change it</button>}
            {isHost && !member.isMe && member.take !== null && (
              <Sure ask={`Delete what ${member.name} wrote?`} yes="Delete it" onYes={() => void change({ do: "take down", club: club.id, round: round.id, handle: member.handle })}>Delete</Sure>
            )}
          </li>
        ))}
      </ul>
      {me?.isTakenDown ? (
        <p>The person who runs the club took your take down.</p>
      ) : isWriting && (
        <form className="take" onSubmit={(event) => void save(event)}>
          <label><span className={isOpen ? undefined : "sr-only"}>Your take</span>
            <textarea ref={box} value={text} onChange={(event) => { setText(event.target.value); setAdvice(""); }} maxLength={MOST_TAKE} rows={4} placeholder="Best episode? Worst decision? Was it peak?" aria-invalid={advice !== ""} aria-describedby="take-problem" />
          </label>
          <p id="take-problem" className="problem" role="alert">{advice}</p>
          <button type="submit" className="go" disabled={isBusy || text.trim() === mine}>Save your take</button>
          {mine && <button type="button" className="quiet" onClick={() => { setText(mine); setAdvice(""); setIsWriting(false); }}>Cancel</button>}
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

/** What to watch next. Everyone puts shows up and votes, and once the time is up the one who runs the club picks. */
function Next({ club, shows, change, isBusy }: { club: ClubPage; shows: ClubShow[]; change: Change; isBusy: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const isHere = useIsHere();
  const watched = new Set([club.round, ...club.others].map(({ show }) => show.id));
  const canPick = club.isHost && club.isOpen;
  const pick = (show: number) => {
    if (form.current?.reportValidity()) void change({ do: "pick", club: club.id, show, ...readLength(form.current) });
  };
  return (
    <section aria-labelledby="next">
      <h2 id="next">What’s next?</h2>
      <p>{!canPick ? "Put shows up and vote for the ones you want." : club.wishes.length > 0 ? "Pick the next show from what the club wants." : "Put a show up, then pick it for next time."}</p>
      {canPick && isHere && club.wishes.length > 0 && <form ref={form} className="boxes" onSubmit={(event) => event.preventDefault()}><LengthBoxes label="How long do you get for the next one?" days={club.days} /></form>}
      {club.wishes.length > 0 && (
        <ul className="wishes">
          {club.wishes.map((wish) => <WishRow key={wish.id} wish={wish} most={club.members.length} isBusy={isBusy} onToggle={() => void change({ do: wish.isMine ? "unwish" : "wish", club: club.id, show: wish.id })} onPick={canPick ? () => pick(wish.id) : null} />)}
        </ul>
      )}
      <PickShow
        title="One season shows"
        shows={shows.filter(({ id }) => !watched.has(id) && !club.wishes.some((wish) => wish.id === id))}
        picked={[]}
        isBusy={isBusy}
        onPick={(show) => void change({ do: "wish", club: club.id, show: show.id })}
      />
    </section>
  );
}

/** Another last day, how many people fit, and another show while nobody has written about this one. */
function Plans({ club, shows, change, isBusy }: { club: ClubPage; shows: ClubShow[]; change: Change; isBusy: boolean }) {
  const isHere = useIsHere();
  const [isEditing, setIsEditing] = useState(false);
  if (!isHere) return null;
  if (!isEditing) return <button type="button" className="quiet" onClick={() => setIsEditing(true)}>Change the plan</button>;
  const { show, endsAt } = club.round;
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (await change({ do: "plan", club: club.id, endsAt: readEnd(data), most: Number(data.get("most")) })) setIsEditing(false);
  };
  return (
    <form className="plans" onSubmit={(event) => void save(event)}>
      <div className="boxes">
        {!club.isOpen && <EndBox first={new Date(endsAt)} />}
        <MostBox most={club.most} />
      </div>
      <button type="submit" className="go" disabled={isBusy}>Save</button>
      <button type="button" className="quiet" onClick={() => setIsEditing(false)}>Cancel</button>
      {!club.isOpen && !club.members.some(({ hasTake }) => hasTake) && (
        <PickShow title="Or watch something else" shows={shows.filter(({ id }) => id !== show.id)} picked={[]} isBusy={isBusy} onPick={(next) => void change({ do: "pick", club: club.id, show: next.id, endsAt, days: club.days }).then((id) => id && setIsEditing(false))} />
      )}
    </form>
  );
}

const SOON_MS = 86_400_000;
const MOST_SHOWN = 6;

export function Club({ club, shows }: { club: ClubPage; shows: ClubShow[] }) {
  const router = useRouter();
  const { change, isBusy, problem } = useChange();
  const { round: { show, endsAt }, isOpen, isLatest, isHost } = club;
  useReveal(club);

  // Opens the takes when the time is up, and shows what the others did since this page was last looked at.
  useEffect(() => {
    const ms = new Date(endsAt).getTime() - Date.now();
    const timer = !isOpen && ms < SOON_MS ? setTimeout(() => router.refresh(), Math.max(0, ms) + 1000) : undefined;
    const whenSeen = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", whenSeen);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", whenSeen);
    };
  }, [endsAt, isOpen, router]);

  const leave = async () => {
    if ((await change({ do: "leave", club: club.id })) === null) router.push("/village");
  };
  const isLast = club.members.length === 1;

  return (
    <div className="manga village club">
      <SiteNav />
      <main>
        <Link className="all" href={isLatest ? "/village" : clubHref(club.id)} transitionTypes={["back"]}>{isLatest ? "Back to the Village" : `Back to ${club.name}`}</Link>
        <div className="round">
          <ShowCover show={show} />
          <div className="words">
            <h1 data-long={club.name.length > 18 || undefined}>{club.name}</h1>
            <p className="kicker">{!isLatest ? "You watched" : isOpen ? "Time’s up for" : "Now watching"}</p>
            <p className="title">{show.title}</p>
            <dl>
              <div><dt>{isOpen ? "Ended" : "Finish by"}</dt><dd><When at={endsAt} /></dd></div>
              {isLatest && <div><dt>Who’s in</dt><dd>Private. {isHost ? "You say" : "Whoever runs it says"} yes to everyone who joins.</dd></div>}
            </dl>
            <Watching show={show} endsAt={endsAt} />
            <p><Link className="all" href={gradesHref(club.id, isLatest ? undefined : club.round.id)}>See the club’s grades</Link></p>
            {isLatest && isHost && <Plans club={club} shows={shows} change={change} isBusy={isBusy} />}
          </div>
        </div>
        <p className="problem" role="alert">{problem}</p>
        {isLatest && club.asks.length > 0 && <Asks club={club} change={change} isBusy={isBusy} />}
        {isOpen && <Takes club={club} change={change} isBusy={isBusy} />}
        <Crew club={club} change={change} isBusy={isBusy} />
        {!isOpen && <Takes club={club} change={change} isBusy={isBusy} />}
        {isLatest && <Next club={club} shows={shows} change={change} isBusy={isBusy} />}
        {club.others.length > 0 && isLatest && <Rounds title="What you’ve watched" rounds={club.others.slice(0, MOST_SHOWN)} hrefOf={(id) => `${clubHref(club.id)}?round=${id}`} all={historyHref(club.id)} />}
        {isLatest && (
          <p className="leave">
            <Sure ask={isLast ? "You’re the last one, so this deletes the club." : isHost ? "Then whoever has been in it the longest runs it. You’ll need an invite to come back." : "You’ll need a new invite to come back."} yes={isLast ? "Delete the club" : "Leave"} onYes={() => void leave()}>Leave this club</Sure>
          </p>
        )}
      </main>
    </div>
  );
}
