"use client";

import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Board } from "../../lib/board";
import { type Person, type TopShow, toSearch } from "../../lib/people";
import type { Show } from "../../lib/shows";
import { useAccount } from "../account";
import { Poster } from "../board/poster";
import { PageSearch } from "../browse/page-search";
import { ListedSwitch } from "../profile/switches";
import { SiteNav } from "../site-nav";
import { Alike } from "./alike";
import { Cards } from "./cards";

const SETTLED_MS = 350;

const addressOf = (search: string, page = 1) => {
  const query = new URLSearchParams({ ...(search && { q: search }), ...(page > 1 && { page: `${page}` }) });
  return query.size > 0 ? `/people?${query}` : "/people";
};

/** Everyone who has a show. A franchise is all of its parts. */
export const peopleWithHref = (ids: number[], page = 1) => `/people?anime=${ids.join(",")}${page > 1 ? `&page=${page}` : ""}`;

/** The box, which looks for a name as it's typed. Enter works too, also before the page is ready. */
function NameSearch({ search }: { search: string }) {
  const router = useRouter();
  const [typed, setTyped] = useState(search);
  const asked = useRef(search);

  // The address can change by itself, like when someone goes back.
  useEffect(() => {
    if (search === asked.current) return;
    asked.current = search;
    setTyped(search);
  }, [search]);

  useEffect(() => {
    const next = toSearch(typed);
    if (next === asked.current) return;
    const timer = setTimeout(() => {
      asked.current = next;
      router.replace(addressOf(next), { scroll: false });
    }, SETTLED_MS);
    return () => clearTimeout(timer);
  }, [typed, router]);

  return (
    <search>
      <Form action="/people" replace scroll={false} onSubmit={() => { asked.current = toSearch(typed); }}>
        <PageSearch label="Know their name?" name="q" value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={40} placeholder="Someone’s name" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" />
      </Form>
    </search>
  );
}

/** Whether you're on this page yourself, and the way to change it. */
function You() {
  const { status, profile } = useAccount();
  if (status === "out") return <p className="you"><Link href="/sign-in">Sign in</Link> to make a profile people can find.</p>;
  if (status !== "in") return <p className="you" />;
  if (!profile) return <p className="you"><Link href="/me">Pick your name</Link> to get a profile.</p>;
  if (profile.isPrivate) return <p className="you">Your profile is private, so you’re not on this page. <Link href="/me">Change that on your profile</Link></p>;
  return (
    <div className="you">
      <p>{profile.isListed ? "People can find you here." : "You’re not on this page yet. If you turn this on, anyone can find you and see your rankings and watch list."}</p>
      <ListedSwitch isListed={profile.isListed} />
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

/** The shows on the most Mt. Rushmores. Each one leads to the people who have it. */
function TopShows({ top }: { top: TopShow[] }) {
  return (
    <section aria-labelledby="by-show">
      <h2 id="by-show">Start from a show</h2>
      <p>Pick one to see who has it.</p>
      <ul className="tops">
        {top.map(({ anime, label, cover, count }) => (
          <li key={anime}>
            <Link href={peopleWithHref([anime])}>
              <span className="art"><Poster show={{ label, cover: cover ? { large: cover, extraLarge: cover } : null }} /></span>
              <span className="name">{label}</span>
              <span className="count">On {count} Mt. {count === 1 ? "Rushmore" : "Rushmores"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface Props {
  search: string;
  page: number;
  people: Person[];
  hasMore: boolean;
  /** Only on the first page, when nobody is searching. */
  top: TopShow[];
  listed: Show[];
  start: Board;
}

/** People who like the same things first, then the ones behind a show, then everyone. */
export function People({ search, page, people, hasMore, top, listed, start }: Props) {
  const isStart = !search && page === 1;
  return (
    <div className="manga people">
      <SiteNav />
      <main>
        <header>
          <h1>People</h1>
          <NameSearch search={search} />
        </header>
        <You />
        {isStart && <Alike listed={listed} start={start} />}
        {top.length > 0 && <TopShows top={top} />}
        <section aria-labelledby="everyone">
          <h2 id="everyone">{search ? `People named “${search}”` : "Everyone"}</h2>
          <p role="status">
            {people.length === 0 && (search ? "Nobody by that name. They may not have a profile people can find." : page > 1 ? "That’s everyone." : "Nobody’s here yet.")}
          </p>
          <Cards people={people} />
          <Pages page={page} hasMore={hasMore} hrefOf={(to) => addressOf(search, to)} />
        </section>
      </main>
    </div>
  );
}

/** The people who have one show, the ones with it on Mt. Rushmore first. */
export function WithShow({ ids, label, page, people, hasMore }: { ids: number[]; label: string | null; page: number; people: Person[]; hasMore: boolean }) {
  return (
    <div className="manga people">
      <SiteNav />
      <main>
        <header><h1 data-long>{label ? `Who has ${label}` : "Nobody here has this one yet"}</h1></header>
        <p><Link className="all" href="/people">See everyone</Link></p>
        <Cards people={people} />
        <Pages page={page} hasMore={hasMore} hrefOf={(to) => peopleWithHref(ids, to)} />
      </main>
    </div>
  );
}
