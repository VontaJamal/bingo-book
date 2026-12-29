"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { type Asker, type ClubCard, type ClubPage, type ClubShow, clubHref, gradesHref, historyHref, inviteHref, type Member, MOST_TAKE, type Wish } from "../../../lib/club";
import { ADVICE, problemIn } from "../../../lib/words";
import { remember } from "../../anime/known";
import { Poster } from "../../board/poster";
import { usePeek } from "../../browse/peek";
import { syncNow } from "../../account";
import { SiteNav } from "../../site-nav";
import { useIsHere } from "../../use-is-here";
import { Place } from "../../village/place";
import { PickShow, posterOf, sayEpisodes, toAnime } from "../pick-show";
import { EndBox, LengthBoxes, readEnd, readLength } from "../plan-boxes";
import { useChange } from "../use-change";
import { When } from "../when";
import { Rounds } from "./rounds";
import { useMine, useReveal } from "./use-live";
import { Watching } from "./watching";
import { Who } from "./who";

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
  const look = isAlone ? "go" : "quiet";
  const href = () => location.origin + inviteHref(invite?.key ?? "");
  const copy = () => navigator.clipboard.writeText(href()).then(() => setSaid("Copied. Send it to someone you know."), () => setIsShown(true));
  return (
    <div className="invite">
      {isAlone && <p>A club needs people. Send your friends or family the link.</p>}
      {invite ? <button type="button" className={look} onClick={() => void copy()}>Copy invite link</button> : <button type="button" className={look} disabled={isBusy} onClick={() => void change({ do: "invite", club: id })}>Make an invite link</button>}
      <span role="status">{said}</span>
      {isShown && invite && <input readOnly value={href()} aria-label="Invite link" onFocus={(event) => event.currentTarget.select()} />}
    </div>
  );
}

/** Who wants in. Nobody is in the club before the one who runs it says yes. */
function Asks({ club: { id, asks }, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const buttons = ({ name, handle }: Asker) => (
    <p className="do">
      <button type="button" className="go" disabled={isBusy} aria-label={`Let ${name} in`} onClick={() => void change({ do: "answer", club: id, handle, isYes: true })}>Let them in</button>
      <button type="button" className="quiet" disabled={isBusy} aria-label={`Say no to ${name}`} onClick={() => void change({ do: "answer", club: id, handle, isYes: false })}>No</button>
    </p>
  );
  const who = asks.find(({ handle }) => handle === open);
  return (
    <section aria-labelledby="asks" className="asks">
      <h2 id="asks">{asks.length === 1 ? "Someone wants to join" : `${asks.length} people want to join`}</h2>
      <p>Only say yes to people you know. Names can be made up, so check with them first.</p>
      <ul className="crew">
        {asks.map((asker) => (
          <li key={asker.handle}>
            <p className="who"><button type="button" className="name" aria-haspopup="dialog" onClick={() => setOpen(asker.handle)}>{asker.name}</button></p>
            {buttons(asker)}
          </li>
        ))}
      </ul>
      {who && <Who key={who.handle} who={who} isMe={false} onClose={() => setOpen(null)}><p>Wants to join your club.</p>{buttons(who)}</Who>}
    </section>
  );
}

/** Everyone in the club, and who has graded the show. Opening someone stays on the page. */
function Crew({ club, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  const { round: { show }, isHost, isLatest } = club;
  const { live, place: mine } = useMine(show, club.isChecking);
  const [open, setOpen] = useState<string | null>(null);
  const members = club.members.map(live);
  const who = members.find(({ handle }) => handle === open);
  const gradeOf = ({ place, hasGrade }: Member) => (place !== null ? <Place place={place} /> : hasGrade ? "Graded it" : "Hasn’t graded it yet");
  return (
    <section aria-labelledby="crew">
      <h2 id="crew">Members</h2>
      <p className="count">{members.length === 1 ? "Just you so far" : `${members.length} people`}</p>
      <ul className="crew">
        {members.map((member) => (
          <li key={member.handle}>
            <p className="who">
              <button type="button" className="name" aria-haspopup="dialog" onClick={() => setOpen(member.handle)}>{member.name}</button>
              {member.isMe && <span className="me-mark">You</span>}
              {member.isHost && <span className="tag">Runs the club</span>}
            </p>
            <p className="far">{gradeOf(member)}</p>
            {isHost && isLatest && !member.isMe && (
              <Sure ask={`Take ${member.name} out?`} yes="Take them out" onYes={() => void change({ do: "remove", club: club.id, handle: member.handle })}>Take out</Sure>
            )}
          </li>
        ))}
      </ul>
      {who && (
        <Who key={who.handle} who={who} isMe={who.isMe} onClose={() => setOpen(null)}>
          <p className="far">{show.title}: {gradeOf(who)}</p>
          {who.take && <blockquote>{who.take}</blockquote>}
          {!who.isMe && who.hasGrade && mine === null && <p className="note">Grade it too and you’ll see what they gave it.</p>}
        </Who>
      )}
      {isLatest && isHost && <Invite club={club} change={change} isBusy={isBusy} />}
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

/** One take for each person, with no way to answer it. They open once someone has graded the show too, so nobody spoils it or copies anyone. The one who runs the club can take one down, and look before grading to do that. */
function Takes({ club, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  const { isHost, isChecking, hasGraded, round } = club;
  const { live, place } = useMine(round.show, isChecking);
  const members = club.members.map(live);
  const me = members.find(({ isMe }) => isMe);
  const mine = me?.take ?? "";
  const [isWriting, setIsWriting] = useState(mine === "");
  const [text, setText] = useState(mine);
  const [advice, setAdvice] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const isOpen = place !== null;
  const graded = members.filter(({ isMe, hasGrade }) => !isMe && hasGrade).length;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const problem = problemIn(text);
    setAdvice(problem ? ADVICE[problem] : "");
    if (problem) return box.current?.focus();
    // The server wants the grade first, and they may have given it a moment ago.
    if (!hasGraded) await syncNow();
    if (await change({ do: "take", club: club.id, round: round.id, text })) setIsWriting(text.trim() === "");
  };
  const said = members.filter(({ take, place, isMe }) => (isMe ? isOpen && !isWriting && take !== null : take !== null || place !== null));

  return (
    <section aria-labelledby="takes">
      <h2 id="takes">What everyone thought</h2>
      {!isOpen && <p>{graded === 0 ? "Grade the show when you’re done, then write what you thought." : `${graded === 1 ? "1 person has" : `${graded} people have`} graded it. Grade it too and you’ll see what they thought.`}</p>}
      {!isOpen && isHost && !isChecking && graded > 0 && <p><Link href={`${clubHref(club.id)}?round=${round.id}&check=yes`} scroll={false}>Check what they wrote first (spoilers)</Link></p>}
      {isOpen && (me?.isTakenDown ? (
        <p>The person who runs the club took your take down.</p>
      ) : isWriting && (
        <form className="take" onSubmit={(event) => void save(event)}>
          <label>Your take
            <textarea ref={box} value={text} onChange={(event) => { setText(event.target.value); setAdvice(""); }} maxLength={MOST_TAKE} rows={4} placeholder="Best episode? Worst decision? Was it peak?" aria-invalid={advice !== ""} aria-describedby="take-problem" />
          </label>
          <p id="take-problem" className="problem" role="alert">{advice}</p>
          <button type="submit" className="go" disabled={isBusy || text.trim() === mine}>Save your take</button>
          {mine && <button type="button" className="quiet" onClick={() => { setText(mine); setAdvice(""); setIsWriting(false); }}>Cancel</button>}
        </form>
      ))}
      <ul className="takes">
        {said.map((member) => (
          <li key={member.handle}>
            <p className="who"><span className="name">{member.name}</span>{member.place !== null && <Place place={member.place} />}</p>
            {member.take !== null && <blockquote>{member.take}</blockquote>}
            {member.isMe && <button type="button" className="quiet" onClick={() => { setText(mine); setIsWriting(true); }}>Change it</button>}
            {isHost && !member.isMe && member.take !== null && (
              <Sure ask={`Delete what ${member.name} wrote?`} yes="Delete it" onYes={() => void change({ do: "take down", club: club.id, round: round.id, handle: member.handle })}>Delete</Sure>
            )}
          </li>
        ))}
      </ul>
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

/** What to watch next. It's only there once the one who runs the club is ready for it: then everyone puts shows up and votes, and they pick. */
function Next({ club, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const isHere = useIsHere();
  const { id, isHost, isPicking, wishes } = club;
  if (!isPicking) return isHost && <p className="ready"><button type="button" className="go" disabled={isBusy} onClick={() => void change({ do: "picking", club: id, isOn: true })}>Pick the next show</button></p>;
  const pick = (show: number) => {
    if (form.current?.reportValidity()) void change({ do: "pick", club: id, show, ...readLength(form.current) });
  };
  return (
    <section aria-labelledby="next">
      <h2 id="next">What’s next?</h2>
      <p>{isHost ? "The whole club can put shows up and vote now. Pick one when you’re ready." : "Put up what you want to watch, and vote."}</p>
      <PickShow label="Search for a show to put up" isBusy={isBusy} onPick={(show) => void change({ do: "wish", club: id, show: show.id })} />
      {isHost && isHere && wishes.length > 0 && <form ref={form} className="boxes" onSubmit={(event) => event.preventDefault()}><LengthBoxes label="How long do you get to watch it?" days={club.days} /></form>}
      {wishes.length > 0 && (
        <ul className="wishes">
          {wishes.map((wish) => <WishRow key={wish.id} wish={wish} most={club.members.length} isBusy={isBusy} onToggle={() => void change({ do: wish.isMine ? "unwish" : "wish", club: id, show: wish.id })} onPick={isHost ? () => pick(wish.id) : null} />)}
        </ul>
      )}
      {isHost && <button type="button" className="quiet" disabled={isBusy} onClick={() => void change({ do: "picking", club: id, isOn: false })}>Not yet</button>}
    </section>
  );
}

/** Another last day, and another show while nobody has written about this one. */
function Plans({ club, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  const isHere = useIsHere();
  const [isEditing, setIsEditing] = useState(false);
  if (!isHere) return null;
  if (!isEditing) return <button type="button" className="quiet" onClick={() => setIsEditing(true)}>Change the show or the date</button>;
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (await change({ do: "plan", club: club.id, endsAt: readEnd(event.currentTarget) })) setIsEditing(false);
  };
  return (
    <form className="plans" onSubmit={(event) => void save(event)}>
      {!club.members.some(({ hasTake }) => hasTake) && <PickShow label="Search for another show" isBusy={isBusy} onPick={(show) => void change({ do: "swap", club: club.id, show: show.id }).then((id) => id && setIsEditing(false))} />}
      <div className="boxes"><EndBox first={new Date(club.round.endsAt)} /></div>
      <button type="submit" className="go" disabled={isBusy}>Save the date</button>
      <button type="button" className="quiet" onClick={() => setIsEditing(false)}>Cancel</button>
    </form>
  );
}

/** The way to all of their clubs, and straight to another one. */
function Switcher({ here, clubs }: { here: string; clubs: ClubCard[] }) {
  const list = useRef<HTMLUListElement>(null);
  // With more of them than fit, this one is in view.
  useEffect(() => {
    const row = list.current;
    const one = row?.querySelector("[aria-current]");
    if (row && one) row.scrollLeft += one.getBoundingClientRect().left - row.getBoundingClientRect().left - 4;
  }, [here]);
  return <nav className="switcher" aria-label="Your clubs">
    <Link className="all" href="/club" transitionTypes={["back"]}>All your clubs</Link>
    {clubs.length > 1 && <ul ref={list}>{clubs.map(({ id, name, show, asks }) => (
      <li key={id}><Link href={clubHref(id)} aria-current={id === here ? "page" : undefined}><strong>{name}</strong><span>{show.title}</span>{asks > 0 && <b className="asks">{asks}<span className="sr-only">{asks === 1 ? " person wants" : " people want"} to join</span></b>}</Link></li>
    ))}</ul>}
  </nav>;
}

const MOST_SHOWN = 6;

export function Club({ club, clubs }: { club: ClubPage; clubs: ClubCard[] }) {
  const router = useRouter();
  const { change, isBusy, problem } = useChange();
  const { round: { show, endsAt }, isOver, isLatest, isHost } = club;
  const host = club.members.find((member) => member.isHost);
  useReveal(club);

  // Shows what the others did since this page was last looked at.
  useEffect(() => {
    const whenSeen = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", whenSeen);
    return () => document.removeEventListener("visibilitychange", whenSeen);
  }, [router]);

  const leave = async () => {
    if ((await change({ do: "leave", club: club.id })) === null) router.push("/club");
  };
  const isLast = club.members.length === 1;

  return (
    <div className="manga village club">
      <SiteNav />
      <main>
        {isLatest ? <Switcher here={club.id} clubs={clubs} /> : <Link className="all" href={clubHref(club.id)} transitionTypes={["back"]}>Back to {club.name}</Link>}
        <div className="round">
          <ShowCover show={show} />
          <div className="words">
            <p className="kicker">{isHost ? "Your anime club" : `${host?.name}’s anime club`}</p>
            <h1 data-long={club.name.length > 18 || undefined}>{club.name}</h1>
            <p className="kicker">{!isLatest ? "You watched" : isOver ? "Time’s up for" : "Now watching"}</p>
            <p className="title">{show.title}</p>
            <dl><div><dt>{isOver ? "Ended" : "Finish by"}</dt><dd><When at={endsAt} /></dd></div></dl>
            <Watching show={show} endsAt={endsAt} hasGraded={club.hasGraded} />
            <p><Link className="all" href={gradesHref(club.id, isLatest ? undefined : club.round.id)}>See the club’s grades</Link></p>
            {isLatest && isHost && <Plans club={club} change={change} isBusy={isBusy} />}
          </div>
        </div>
        <p className="problem" role="alert">{problem}</p>
        {isLatest && club.asks.length > 0 && <Asks club={club} change={change} isBusy={isBusy} />}
        {isLatest && club.isPicking && <Next club={club} change={change} isBusy={isBusy} />}
        <Takes club={club} change={change} isBusy={isBusy} />
        <Crew club={club} change={change} isBusy={isBusy} />
        {isLatest && !club.isPicking && <Next club={club} change={change} isBusy={isBusy} />}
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
