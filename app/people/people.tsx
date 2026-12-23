"use client";

import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { type Person, toSearch } from "../../lib/people";
import { profileHref } from "../../lib/site";
import { useAccount } from "../account";
import { Poster } from "../board/poster";
import { PageSearch } from "../browse/page-search";
import { ListedSwitch } from "../profile/switches";
import { SiteNav } from "../site-nav";

const SETTLED_MS = 350;

const addressOf = (search: string, page = 1) => {
  const query = new URLSearchParams({ ...(search && { q: search }), ...(page > 1 && { page: `${page}` }) });
  return query.size > 0 ? `/people?${query}` : "/people";
};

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
        <PageSearch name="q" value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={40} placeholder="Someone’s name" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" />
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

function Card({ person: { name, handle, isMe, four, graded, watching } }: { person: Person }) {
  return (
    <li>
      <article>
        <h2><Link href={profileHref(handle)}>{name}</Link>{isMe && <span className="me-mark">You</span>}</h2>
        {four.length > 0
          ? <ul aria-label="Mt. Rushmore">{four.map((show) => <li key={show.name}><span className="art"><Poster show={show} /></span><span className="sr-only">{show.label}</span></li>)}</ul>
          : <p className="no-four">No Mt. Rushmore yet</p>}
        <p>{graded === 0 ? "Nothing graded yet" : `${graded} graded`}{watching && <span>Watching {watching}</span>}</p>
      </article>
    </li>
  );
}

interface Props {
  search: string;
  page: number;
  people: Person[];
  hasMore: boolean;
}

export function People({ search, page, people, hasMore }: Props) {
  return (
    <div className="manga people">
      <SiteNav />
      <main>
        <header>
          <h1>People</h1>
          <NameSearch search={search} />
        </header>
        <You />
        <p role="status">
          {search && people.length > 0 && `People named “${search}”`}
          {people.length === 0 && (search ? `Nobody here goes by “${search}”. They may not have a profile people can find.` : page > 1 ? "That’s everyone." : "Nobody’s here yet.")}
        </p>
        <ul className="cards">{people.map((person) => <Card key={person.handle} person={person} />)}</ul>
        {(page > 1 || hasMore) && (
          <nav aria-label="Pages">
            {page > 1 && <Link className="go" href={addressOf(search, page - 1)}>Back</Link>}
            {hasMore && <Link className="go" href={addressOf(search, page + 1)}>More people</Link>}
          </nav>
        )}
      </main>
    </div>
  );
}
