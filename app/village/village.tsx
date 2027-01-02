"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import { type Board, SPOTS } from "../../lib/board";
import type { Anime } from "../../lib/catalog";
import type { ClubCard } from "../../lib/club";
import { type Found, type Person, type TopShow, toCode } from "../../lib/village";
import type { Show } from "../../lib/shows";
import { profileHref } from "../../lib/site";
import { useAccount } from "../account";
import { usePeek } from "../browse/peek";
import { useBusy } from "../click-feedback";
import { useCollection } from "../collection";
import { Poster } from "../board/poster";
import { PageSearch } from "../browse/page-search";
import { Sideways } from "../browse/sideways";
import { FinishFour, Held, TeenJoin, VillageSwitch, WhileOff } from "../profile/switches";
import { usePickFour } from "../profile/use-pick-four";
import { YourId } from "../profile/your-id";
import { SiteNav } from "../site-nav";
import { Alike, Few } from "./alike";
import { Cards } from "./cards";
import { Clubs } from "./clubs";
import { PickName } from "./pick-name";
import { Start } from "./start";

/** Up to here everyone fits on the screen, so there's nothing to sort or search through. */
const FEW = 6;

const addressOf = (page: number) => (page > 1 ? `/village?page=${page}` : "/village");

/** Everyone who likes a show. A franchise is all of its parts. */
export const whoLikesHref = (ids: number[], page = 1) => `/village?anime=${ids.join(",")}${page > 1 ? `&page=${page}` : ""}`;

/**
 * The box for an ID someone gave out. A whole one opens their profile right away. Enter works too, also before the page is ready.
 * It asks whose it is before it goes anywhere: a page that sends people on leaves an empty one on the screen in between.
 */
function IdSearch({ typed: before, problem: first }: { typed: string; problem: string | null }) {
  const router = useRouter();
  const [typed, setTyped] = useState(before);
  const [problem, setProblem] = useState(first);
  const asked = useRef(toCode(before));
  /** Only the last one asked for may open. */
  const latest = useRef<AbortController>(null);
  const [isLooking, startLooking] = useTransition();
  useBusy(isLooking);
  useEffect(() => () => latest.current?.abort(), []);

  const look = (id: string) => {
    latest.current?.abort();
    const { signal } = (latest.current = new AbortController());
    startLooking(async () => {
      const found = await fetch(`/api/village/id?id=${encodeURIComponent(id)}`, { signal })
        .then((response): Promise<Found> => (response.ok ? response.json() : Promise.reject(response.status)))
        .catch((): Found => ({ problem: "That didn’t load. Press Enter to try again." }));
      if (signal.aborted) return;
      startLooking(() => {
        if ("handle" in found) router.push(profileHref(found.handle));
        else setProblem(found.problem);
      });
    });
  };

  const type = (next: string) => {
    setTyped(next);
    const code = toCode(next);
    if (code === asked.current) return;
    asked.current = code;
    setProblem(null);
    if (code) look(code);
    else latest.current?.abort();
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (typed.trim()) look(typed);
  };

  return (
    <search>
      <form action="/village" onSubmit={onSubmit}>
        <PageSearch label="Got someone’s ID?" name="id" value={typed} onChange={(event) => type(event.target.value)} maxLength={40} autoCapitalize="characters" placeholder="K7M2Q" autoComplete="off" spellCheck={false} enterKeyHint="search" aria-describedby="id-problem" />
      </form>
      <p id="id-problem" role="status">{problem}</p>
    </search>
  );
}

/** Whether you're on this page yourself, and the way to change it. */
function You({ listed, start, onPickFour }: { listed: Show[]; start: Board; onPickFour: () => void }) {
  const { status, profile, isTeen } = useAccount();
  const { board } = useCollection(listed, start);
  if (status === "out") return <p className="you"><Link href="/sign-in">Sign in</Link> to join, and get an ID to give your friends.</p>;
  if (status !== "in") return <p className="you" />;
  if (isTeen) return <p className="you"><TeenJoin /></p>;
  if (!profile) return <div className="you"><PickName /></div>;
  if (profile.isHeld) return <p className="you"><Held /></p>;
  return (
    <div className="you">
      <p>{profile.isListed ? board.four.length < SPOTS ? <FinishFour four={board.four} onPick={onPickFour} /> : "People can find you here." : "You’re not here yet. If you turn this on, anyone online can see your name, rankings and watch list."}</p>
      <VillageSwitch profile={profile} />
      {!profile.isListed && <p><WhileOff profile={profile} /></p>}
      {!profile.isPrivate && <YourId code={profile.code} />}
    </div>
  );
}

function Pages({ page, hasMore, hrefOf }: { page: number; hasMore: boolean; hrefOf: (page: number) => string }) {
  if (page === 1 && !hasMore) return null;
  return (
    <nav aria-label="Pages">
      {page > 1 && <Link className="go" href={hrefOf(page - 1)}>Back</Link>}
      {hasMore && <Link className="go" href={hrefOf(page + 1)}>More people</Link>}
    </nav>
  );
}

/** The preview says what it is, and it leads to the people who like it. */
function TopShow({ show: { anime, label, cover, count } }: { show: TopShow }) {
  const about: Anime = { id: anime, title: label, cover: cover ?? "", color: null, year: null, isSequel: false };
  const peek = usePeek(about, true);
  return (
    <div>
      <Link href={whoLikesHref([anime])} {...peek.trigger} onClick={peek.close}>
        <span className="art cover-box" {...peek.cover}><Poster show={{ label, cover: cover ? { large: cover, extraLarge: cover } : null }} /></span>
        <span className="name">{label}</span>
        <span className="count">{count} {count === 1 ? "person is" : "people are"} into it</span>
      </Link>
      {peek.card}
    </div>
  );
}

const TopShows = ({ top }: { top: TopShow[] }) => (
  <Sideways title="Pick a show, see who’s into it" className="tops">
    {top.map((show) => <TopShow key={show.anime} show={show} />)}
  </Sideways>
);

interface Props {
  /** The ID someone looked for, and why it didn't open a profile. */
  typed: string;
  problem: string | null;
  page: number;
  people: Person[];
  hasMore: boolean;
  /** The clubs they're in, only on the first page. */
  clubs: ClubCard[];
  /** Only on the first page. */
  top: TopShow[];
  /** Shows to fill the page with, while there's nobody else in the Village. */
  popular: Anime[] | null;
  listed: Show[];
  start: Board;
}

/** People who like the same things first, then the ones behind a show, then everyone. Until someone else is here, it's theirs to start. */
export function Village({ typed, problem, page, people, hasMore, clubs, top, popular, listed, start }: Props) {
  const four = usePickFour(useCollection(listed, start));
  /** Picking the four happens on this page, whichever way it looks. */
  const picking = four.dialog;
  const others = people.filter(({ isMe }) => !isMe);
  const isSmall = page === 1 && !hasMore && others.length <= FEW;
  const search = <IdSearch typed={typed} problem={problem} />;
  if (popular) {
    return (
      <div className="manga village">
        <SiteNav />
        <Start clubs={clubs} people={people} popular={popular} listed={listed} start={start} search={typed && search} onPickFour={four.ask} />
        {picking}
      </div>
    );
  }
  return (
    <div className="manga village">
      <SiteNav />
      <main>
        <header>
          <div>
            <h1>Find your village</h1>
            <p className="lead">Meet people through the anime they love. Open anyone to see their rankings.</p>
          </div>
          {search}
        </header>
        {isSmall ? (
          <div className="small">
            <section aria-labelledby="here">
              <h2 id="here">Who’s here</h2>
              <Few people={others} listed={listed} start={start} />
            </section>
            <aside aria-label="You"><You listed={listed} start={start} onPickFour={four.ask} /></aside>
          </div>
        ) : <You listed={listed} start={start} onPickFour={four.ask} />}
        {page === 1 && <Clubs clubs={clubs} />}
        {!isSmall && <>
          {page === 1 && <Alike listed={listed} start={start} onPickFour={four.ask} />}
          {top.length > 0 && <TopShows top={top} />}
          <section aria-labelledby="everyone">
            <h2 id="everyone">Everyone</h2>
            <p role="status">{people.length === 0 && "That’s everyone."}</p>
            <Cards people={people} />
            <Pages page={page} hasMore={hasMore} hrefOf={addressOf} />
          </section>
        </>}
      </main>
      {picking}
    </div>
  );
}

/** The people who like one show, the ones with it on Mt. Rushmore first and then the best grades. */
export function WhoLikesShow({ ids, label, page, people, hasMore }: { ids: number[]; label: string | null; page: number; people: Person[]; hasMore: boolean }) {
  return (
    <div className="manga village">
      <SiteNav />
      <main>
        <header><h1 data-long>{label ? `Who’s into ${label}` : "Be the first one into it"}</h1></header>
        {label ? <p className="rule">On their Mt. Rushmore, or graded B or higher.</p> : <p className="rule"><Link className="go" href={`/anime?id=${ids[0]}`}>Go to its page</Link></p>}
        <p><Link className="all" href="/village">See everyone</Link></p>
        <Cards people={people} />
        <Pages page={page} hasMore={hasMore} hrefOf={(to) => whoLikesHref(ids, to)} />
      </main>
    </div>
  );
}
