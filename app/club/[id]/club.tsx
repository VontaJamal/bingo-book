"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { type Asker, type ClubCard, type ClubPage, type ClubShow, clubHref, clubPlace, gradesHref, historyHref, FIRST_CHAPTERS, inviteHref, type Member, MOST_TAKE, type Wish, wordsFor } from "../../../lib/club";
import { ADVICE, problemIn } from "../../../lib/words";
import { remember } from "../../anime/known";
import { Poster } from "../../board/poster";
import { usePeek } from "../../browse/peek";
import { syncNow, useAccount } from "../../account";
import { SiteNav } from "../../site-nav";
import { useIsHere } from "../../use-is-here";
import { showOf, useSeasons } from "../../use-seasons";
import { Place } from "../../village/place";
import { ClubNameBox } from "../name-box";
import { PartBoxes } from "../chapter-boxes";
import { pageOf, PickShow, posterOf, sayEpisodes, toAnime } from "../pick-show";
import { EndBox, LengthBoxes, readEnd, readLength } from "../plan-boxes";
import { PublicBoxes, readMost } from "../public-boxes";
import { type Choice, nameIn } from "../season-boxes";
import { ReportButton } from "../report-button";
import { Sure } from "../sure";
import { useChange } from "../use-change";
import { When } from "../when";
import { Rounds } from "./rounds";
import { Countdown } from "./countdown";
import { useMine, useReveal } from "./use-live";
import { Take } from "./take";
import { Watching } from "./watching";
import { Who } from "./who";

type Change = ReturnType<typeof useChange>["change"];

function ShowCover({ show }: { show: ClubShow }) {
  const peek = usePeek(toAnime(show), true);
  return (
    <>
      <Link className="cover art" href={pageOf(show)} aria-label={show.title} {...peek.trigger} {...peek.cover} onClick={() => { peek.close(); remember(toAnime(show), pageOf(show)); }}>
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
      {isAlone && <p>Send your friends or family the link.</p>}
      {invite ? <button type="button" className={look} onClick={() => void copy()}>Copy invite link</button> : <button type="button" className={look} disabled={isBusy} onClick={() => void change({ do: "invite", club: id })}>Make an invite link</button>}
      <span role="status">{said}</span>
      {isShown && invite && <input readOnly value={href()} aria-label="Invite link" onFocus={(event) => event.currentTarget.select()} />}
    </div>
  );
}

/** Who wants in. Nobody is in the club before the one who runs it says yes. */
function Asks({ club: { id, asks, most }, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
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
      <p>{most === null ? "Only say yes to people you know. Names can be made up, so check with them first." : "Anyone who’s 18 or older can ask, so you may not know them. Open a name to see more before you say yes."}</p>
      <ul className="crew">
        {asks.map((asker) => (
          <li key={asker.handle}>
            <p className="who"><button type="button" className="name" aria-haspopup="dialog" onClick={() => setOpen(asker.handle)}>{asker.name}</button></p>
            {buttons(asker)}
          </li>
        ))}
      </ul>
      {who && <Who key={who.handle} who={who} isMe={false} onClose={() => setOpen(null)}><p>Wants to join your club.</p>{buttons(who)}<ReportButton club={id} what={{ kind: "person", handle: who.handle }} says={`Report ${who.name}`} isSaid /></Who>}
    </section>
  );
}

/** Takes someone out of the club, for the one who runs it. The invite link stops too, or they could ask again with it. */
const Remove = ({ who, isBusy, onYes }: { who: Member; isBusy: boolean; onYes: (who: Member) => void }) => (
  <Sure look="extra" isBusy={isBusy} ask={`Remove ${who.name}? Their grades and reviews leave the club too, and your invite link stops working.`} yes="Yes, remove them" onYes={() => onYes(who)}>{`Remove ${who.name}`}</Sure>
);

/** Everyone in the club, and who has graded the show. Opening someone stays on the page. */
function Crew({ club, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  const { round: { show }, isHost, isLatest } = club;
  const { live, place: mine } = useMine(show, club.isChecking);
  const [open, setOpen] = useState<string | null>(null);
  const members = club.members.map(live);
  const who = members.find(({ handle }) => handle === open);
  const graded = members.filter(({ hasGrade }) => hasGrade).length;
  const canRemove = ({ isMe }: Member) => isHost && isLatest && !isMe;
  const remove = ({ handle }: Member) => void change({ do: "remove", club: club.id, handle }).then((id) => { if (id) setOpen(null); });
  const gradeOf = ({ place, hasGrade }: Member) => (place !== null ? <Place place={place} /> : hasGrade ? "Graded it" : "Hasn’t graded it yet");
  return (
    <section aria-labelledby="crew">
      <h2 id="crew">Members</h2>
      {members.length > 1 && <p className="count">{members.length}{club.most !== null && ` of ${club.most}`} people, {graded === members.length ? "and everyone graded it" : `${graded} graded it so far`}</p>}
      <ul className="crew">
        {members.map((member) => (
          <li key={member.handle}>
            <p className="who">
              <button type="button" className="name" aria-haspopup="dialog" onClick={() => setOpen(member.handle)}>{member.name}</button>
              {member.isMe && <span className="me-mark">You</span>}
              {member.isHost && <span className="tag">Club Kage</span>}
            </p>
            <p className="far">{gradeOf(member)}</p>
            {canRemove(member) && <Remove who={member} isBusy={isBusy} onYes={remove} />}
          </li>
        ))}
      </ul>
      {who && (
        <Who key={who.handle} who={who} isMe={who.isMe} onClose={() => setOpen(null)}>
          <p className="far">{show.says}: {gradeOf(who)}</p>
          {who.take && <Take name={who.name} text={who.take} />}
          {!who.isMe && who.hasGrade && mine === null && <p className="note">Grade it too and you’ll see what they gave it.</p>}
          {!who.isMe && <ReportButton club={club.id} what={{ kind: "person", handle: who.handle }} says={`Report ${who.name}`} isSaid />}
          {canRemove(who) && <div className="remove"><Remove who={who} isBusy={isBusy} onYes={remove} /></div>}
        </Who>
      )}
      {isLatest && isHost && <Invite club={club} change={change} isBusy={isBusy} />}
    </section>
  );
}

/** One take for each person, with no way to answer it. They open once someone has graded the show too, so nobody spoils it or copies anyone. The one who runs the club can take one down, and look before grading to do that. */
function Takes({ club, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  const { isHost, isChecking, hasGraded, round } = club;
  const { live, place, isAgain, isDue } = useMine(round.show, isChecking);
  const words = wordsFor(club.isManga);
  const members = club.members.map(live);
  const me = members.find(({ isMe }) => isMe);
  const mine = me?.take ?? "";
  const [isWriting, setIsWriting] = useState(mine === "");
  const [text, setText] = useState(mine);
  const [advice, setAdvice] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  /** Reading the next part of a manga, they see what the others say once they've read it too. */
  const isBehind = club.isManga && isAgain;
  const isOpen = place !== null && !isBehind && !isDue;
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
      {isBehind && <p>{round.show.upTo === null ? "Finish it" : `Read up to chapter ${round.show.upTo}`} and you’ll see what everyone thought.</p>}
      {isDue && <p>Say if your grade still fits and you’ll see what everyone thought.</p>}
      {!isOpen && !isBehind && !isDue && <p>{graded === 0 ? `Grade the ${words.one} when you’re done, then write what you thought.` : `${graded === 1 ? "1 person has" : `${graded} people have`} graded it. Grade it too and you’ll see what they thought.`}</p>}
      {!isOpen && isHost && !isChecking && graded > 0 && <p><Link href={`${clubHref(club.id)}?round=${round.id}&check=yes`} scroll={false}>Check what they wrote first (spoilers)</Link></p>}
      {isOpen && (me?.isTakenDown ? (
        <p>Your take was taken down.</p>
      ) : isWriting && (
        <form className="take" onSubmit={(event) => void save(event)}>
          {club.isGrown && <p className="note">Anyone in the club can read this, and you may not know all of them.</p>}
          <label>Your take
            <textarea ref={box} value={text} onChange={(event) => { setText(event.target.value); setAdvice(""); }} maxLength={MOST_TAKE} rows={6} placeholder={`Best ${words.part}? Worst decision? Was it peak? Say as much as you want.`} aria-invalid={advice !== ""} aria-describedby="take-problem" />
          </label>
          {text.length > MOST_TAKE * 0.9 && <p className="count">{(MOST_TAKE - text.length).toLocaleString("en-US")} characters left</p>}
          <p id="take-problem" className="problem" role="alert">{advice}</p>
          <button type="submit" className="go" disabled={isBusy || text.trim() === mine}>Save your take</button>
          {mine && <button type="button" className="quiet" onClick={() => { setText(mine); setAdvice(""); setIsWriting(false); }}>Cancel</button>}
        </form>
      ))}
      <ul className="takes">
        {said.map((member) => (
          <li key={member.handle}>
            <p className="who"><span className="name">{member.name}</span>{member.place !== null && <Place place={member.place} />}</p>
            {member.take !== null && <Take name={member.name} text={member.take} />}
            {member.isMe && <button type="button" className="quiet" onClick={() => { setText(mine); setIsWriting(true); }}>Change it</button>}
            {!member.isMe && member.take !== null && <ReportButton club={club.id} what={{ kind: "take", round: round.id, handle: member.handle }} says={`Report what ${member.name} wrote`} />}
            {isHost && !member.isMe && member.take !== null && (
              <Sure ask={`Delete what ${member.name} wrote?`} yes="Delete it" onYes={() => void change({ do: "take down", club: club.id, round: round.id, handle: member.handle })}>Delete</Sure>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

const sayVotes = (count: number) => (count === 1 ? "1 vote" : `${count} votes`);

function WishRow({ wish, isBusy, onToggle }: { wish: Wish; isBusy: boolean; onToggle: () => void }) {
  const peek = usePeek(toAnime(wish), true);
  return (
    <li>
      <Link className="art" href={pageOf(wish)} aria-label={wish.title} {...peek.trigger} {...peek.cover} onClick={() => { peek.close(); remember(toAnime(wish), pageOf(wish)); }}><Poster show={posterOf(wish)} /></Link>
      {peek.card}
      <div>
        <p className="name">{wish.title}</p>
        <p className="count">{[sayEpisodes(wish.episodes, wish.isManga), sayVotes(wish.count)].filter(Boolean).join(", ")}</p>
        <button type="button" className="vote" aria-pressed={wish.isMine} aria-label={`Vote for ${wish.title}`} disabled={isBusy} onClick={onToggle}>{wish.isMine ? "You voted" : "Vote"}</button>
      </div>
    </li>
  );
}

/** The last step, for the one who runs the club: which of the shows it is, and how long everyone gets. The one with the most votes is filled in. */
function Choose({ club: { id, isManga, wishes, days, round, others }, change, isBusy }: { club: ClubPage; change: Change; isBusy: boolean }) {
  const isHere = useIsHere();
  useSeasons();
  const [chosen, setChosen] = useState<number | null>(null);
  const show = wishes.find((wish) => wish.id === chosen) ?? wishes[0];
  const [season, setSeason] = useState<Choice | null>(null);
  const ids = show && (showOf(show.id)?.seasons.map(({ id }) => id) ?? [show.id]);
  // A season only counts for the show it's from.
  // When they're in the middle of it, the next part comes after the last one.
  const before = [round, ...others].find((one) => one.show.id === show?.id)?.show.upTo ?? 0;
  const choice = show && (season && ids?.includes(season.anime.id) ? season : { anime: toAnime(show), isWhole: false, upTo: isManga ? before + FIRST_CHAPTERS : null });
  if (!isHere || !show || !choice) return null;
  const start = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void change({ do: "pick", club: id, show: choice.anime.id, isWhole: choice.isWhole, upTo: choice.upTo, ...readLength(event.currentTarget) });
  };
  return (
    <form className="choose" onSubmit={start}>
      <h3>2. You pick one</h3>
      <div className="boxes">
        <label>The next {wordsFor(isManga).one}
          <select value={show.id} onChange={(event) => { setChosen(Number(event.target.value)); setSeason(null); }}>
            {wishes.map((wish) => <option key={wish.id} value={wish.id}>{wish.title} ({sayVotes(wish.count)})</option>)}
          </select>
        </label>
      </div>
      <PartBoxes isManga={isManga} value={choice} onChange={setSeason} />
      <div className="boxes"><LengthBoxes label={`How long do you get to ${wordsFor(isManga).do} it?`} days={days} /></div>
      <button type="submit" className="go" disabled={isBusy}>Start {nameIn(show)}</button>
    </form>
  );
}

/** What to watch next. It's only there once the one who runs the club is ready for it: then everyone suggests shows and votes, and they pick. */
function Next({ club, host, change, isBusy }: { club: ClubPage; host: string; change: Change; isBusy: boolean }) {
  const { id, isManga, isHost, isPicking, wishes } = club;
  const words = wordsFor(isManga);
  if (!isPicking) return isHost && <p className="ready"><button type="button" className="go" disabled={isBusy} onClick={() => void change({ do: "picking", club: id, isOn: true })}>Pick the next {words.one}</button></p>;
  return (
    <section aria-labelledby="next" className="next">
      <h2 id="next">{isHost ? `Pick the next ${words.one}` : `What should the club ${words.do} next?`}</h2>
      {isHost ? <h3>1. Everyone suggests {words.many} and votes</h3> : <p>Suggest a {words.one}, or vote for the ones here. Then {host}, the Club Kage, picks one.</p>}
      <PickShow isManga={isManga} label={`Search for a ${words.one} to suggest`} isBusy={isBusy} onPick={(show) => void change({ do: "wish", club: id, show: show.id })} />
      {wishes.length > 0 && (
        <ul className="wishes">
          {wishes.map((wish) => <WishRow key={wish.id} wish={wish} isBusy={isBusy} onToggle={() => void change({ do: wish.isMine ? "unwish" : "wish", club: id, show: wish.id })} />)}
        </ul>
      )}
      {isHost && <Choose club={club} change={change} isBusy={isBusy} />}
      {isHost && <button type="button" className="quiet" disabled={isBusy} onClick={() => void change({ do: "picking", club: id, isOn: false })}>Not now</button>}
    </section>
  );
}

/** The club's own grade, out of everyone who has graded the show so far. Like the others' grades, it's only there after your own. */
function Average({ club }: { club: ClubPage }) {
  const { live, place: mine } = useMine(club.round.show, club.isChecking);
  const places = club.members.map(live).flatMap(({ place }) => (place === null ? [] : [place]));
  const all = clubPlace(places);
  if (mine === null || all === null || places.length < 2) return null;
  return <p className="average">The club gives it <Place place={all} /><span className="count">{places.length} grades so far</span></p>;
}

/** Everything the one who runs the club can change: its name, the last day, the show while nobody has written about it, and whether it goes on at all. */
function Edit({ club, change, isBusy, onGone }: { club: ClubPage; change: Change; isBusy: boolean; onGone: (how: "leave" | "end") => void }) {
  const isHere = useIsHere();
  const [isEditing, setIsEditing] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const { isTeen } = useAccount();
  const { show } = club.round;
  const words = wordsFor(club.isManga);
  const now: Choice = { anime: toAnime(show), isWhole: show.isWhole, upTo: show.upTo };
  /** What they changed it to, until it's saved. */
  const [next, setNext] = useState<Choice | null>(null);
  if (!isHere) return null;
  const close = () => {
    setNext(null);
    setIsEditing(false);
    requestAnimationFrame(() => button.current?.focus());
  };
  if (!isEditing) return <p className="manage"><button ref={button} type="button" className="extra" onClick={() => setIsEditing(true)}>Edit club</button></p>;
  const last = new Date(club.round.endsAt);
  const hasTakes = club.members.some(({ hasTake }) => hasTake);
  const choice = next ?? now;
  const isSwapped = choice.anime.id !== show.id || choice.isWhole !== show.isWhole || choice.upTo !== show.upTo;
  const heir = club.members.find(({ isMe }) => !isMe);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name")).trim();
    const endsAt = readEnd(form, last);
    if (isSwapped && !(await change({ do: "swap", club: club.id, show: choice.anime.id, isWhole: choice.isWhole, upTo: choice.upTo }))) return;
    const most = isTeen ? club.most : readMost(form);
    if (name === club.name && !endsAt && most === club.most) return close();
    if (await change({ do: "edit", club: club.id, ...(name !== club.name && { name }), ...(endsAt && { endsAt }), ...(most !== club.most && { most }) })) close();
  };
  return (
    <form className="plans" aria-label="Edit club" onSubmit={(event) => void save(event)}>
      {nameIn(choice.anime) !== nameIn(show) && <p className="swapped">Changing to <strong>{nameIn(choice.anime)}</strong></p>}
      <PartBoxes isManga={club.isManga} value={choice} isKept={hasTakes} onChange={setNext} />
      {hasTakes
        ? <p className="note">Someone already wrote about {show.says}, so it stays. To {words.do} something else, pick the next {words.one}.</p>
        : <PickShow isManga={club.isManga} label={`Swap the ${words.one}`} isBusy={isBusy} onPick={(anime) => setNext({ anime, isWhole: false, upTo: club.isManga ? FIRST_CHAPTERS : null })} />}
      <div className="boxes"><ClubNameBox first={club.name} /><EndBox first={last} label={`Last day to ${words.do}`} /></div>
      {!isTeen && <PublicBoxes isManga={club.isManga} first={club.most} members={club.members.length} isGrown={club.isGrown} />}
      <p className="do">
        <button type="submit" className="go" disabled={isBusy}>Save</button>
        <button type="button" className="quiet" onClick={close}>Cancel</button>
      </p>
      <div className="ending">
        {heir && <Sure ask={`${heir.name} becomes the Club Kage, and you’ll need an invite to come back. Your grades and reviews stay in your past clubs.`} yes="Leave" onYes={() => onGone("leave")}>Leave the club</Sure>}
        <Sure ask={`This ends it ${heir ? "for everyone" : "for good"}, and it can’t start again. ${heir ? "Everyone" : "You"} can still look back at it in past clubs.`} yes="End it" onYes={() => onGone("end")}>End the club</Sure>
      </div>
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
      <li key={id}><Link href={clubHref(id)} aria-current={id === here ? "page" : undefined}><strong>{name}</strong><span>{show.says}</span>{asks > 0 && <b className="asks">{asks}<span className="sr-only">{asks === 1 ? " person wants" : " people want"} to join</span></b>}</Link></li>
    ))}</ul>}
  </nav>;
}

const MOST_SHOWN = 6;

export function Club({ club, clubs }: { club: ClubPage; clubs: ClubCard[] }) {
  const router = useRouter();
  const { change, isBusy, problem } = useChange();
  const { round: { show, startedAt, endsAt }, isOver, isLatest, isHost } = club;
  const host = club.members.find((member) => member.isHost);
  const words = wordsFor(club.isManga);
  useReveal(club);

  // Shows what the others did since this page was last looked at.
  useEffect(() => {
    const whenSeen = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", whenSeen);
    return () => document.removeEventListener("visibilitychange", whenSeen);
  }, [router]);

  const go = async (how: "leave" | "end") => {
    if ((await change({ do: how, club: club.id })) === null) router.push("/club");
  };

  return (
    <div className={`manga village club ${club.isManga ? "paper" : ""}`}>
      <SiteNav />
      <main>
        {isLatest ? <Switcher here={club.id} clubs={clubs} /> : <Link className="all" href={clubHref(club.id)} transitionTypes={["back"]}>Back to {club.name}</Link>}
        <div className="round">
          <ShowCover show={show} />
          <div className="words">
            <p className="kicker">{isHost ? `Your ${words.club}. You’re the Club Kage.` : `${host?.name}’s ${words.club}`}</p>
            <h1 data-long={club.name.length > 18 || undefined}>{club.name}</h1>
            {club.most !== null && <p className="public-tag">Public club</p>}
            <p className="kicker">{!isLatest ? `You ${words.done}` : isOver ? "Time’s up for" : `Now ${words.doing}`}</p>
            <p className="title">{show.says}</p>
            {isLatest && !isOver ? <Countdown club={club.id} startedAt={startedAt} endsAt={endsAt} /> : <dl><div><dt>{isOver ? "Ended" : "Finish by"}</dt><dd><When at={endsAt} /></dd></div></dl>}
            <Watching show={show} endsAt={endsAt} hasGraded={club.hasGraded} />
            <Average club={club} />
            <p><Link className="all" href={gradesHref(club.id, isLatest ? undefined : club.round.id)}>See the club’s grades</Link></p>
            {isLatest && (isHost
              ? <Edit club={club} change={change} isBusy={isBusy} onGone={(how) => void go(how)} />
              : <p className="manage"><Sure ask="You’ll need a new invite to come back. Your grades and reviews stay in your past clubs." yes="Leave" onYes={() => void go("leave")}>Leave the club</Sure></p>)}
            {isLatest && !isHost && <ReportButton club={club.id} what={{ kind: "club" }} says="Report this club" isSaid />}
          </div>
        </div>
        <p className="problem" role="alert">{problem}</p>
        {isLatest && club.asks.length > 0 && <Asks club={club} change={change} isBusy={isBusy} />}
        {isLatest && club.isPicking && <Next club={club} host={host?.name ?? ""} change={change} isBusy={isBusy} />}
        <Takes club={club} change={change} isBusy={isBusy} />
        <Crew club={club} change={change} isBusy={isBusy} />
        {isLatest && !club.isPicking && <Next club={club} host={host?.name ?? ""} change={change} isBusy={isBusy} />}
        {club.others.length > 0 && isLatest && <Rounds title={`What you’ve ${words.done}`} rounds={club.others.slice(0, MOST_SHOWN)} hrefOf={(id) => `${clubHref(club.id)}?round=${id}`} all={historyHref(club.id)} />}
      </main>
    </div>
  );
}
