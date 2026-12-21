"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import type { Board } from "../../lib/board";
import type { Did } from "../../lib/saved-data";
import type { Show } from "../../lib/shows";
import { signOut, useAccount } from "../account";
import { authClient } from "../auth-client";
import { print } from "../board/grade-mark";
import { Poster } from "../board/poster";
import { useCollection } from "../collection";
import { SiteNav } from "../site-nav";

export interface Lately extends Pick<Did, "kind" | "show"> {
  id: string;
  at: string;
}

const NEXT = 6;
const NEWS = 6;

/** "today", "yesterday" or "Dec 3", by the clock of whoever is looking. */
function when(at: string): string {
  const day = (date: Date) => new Date(date).setHours(0, 0, 0, 0);
  const days = Math.round((day(new Date()) - day(new Date(at))) / 86_400_000);
  if (days <= 0) return "today";
  return days === 1 ? "yesterday" : new Date(at).toLocaleDateString("en", { month: "short", day: "numeric" });
}

function NameForm({ name, onDone }: { name: string; onDone: (name: string) => void }) {
  const [typed, setTyped] = useState(name);
  const [hasFailed, setHasFailed] = useState(false);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const next = typed.trim();
    const { error } = await authClient.updateUser({ name: next }).catch(() => ({ error: true }));
    if (error) setHasFailed(true);
    else onDone(next);
  };
  return (
    <form className="naming" onSubmit={save}>
      <label>
        What should we call you?
        <input value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={40} pattern=".*\S.*" autoComplete="nickname" autoFocus required />
      </label>
      <button type="submit">Save</button>
      {hasFailed && <p role="alert">That didn’t save. Try again.</p>}
    </form>
  );
}

/** Where people land after signing in: who they are, what's next, and what they did lately. */
export function Me({ name: savedName, lately, listed, start }: { name: string; lately: Lately[]; listed: Show[]; start: Board }) {
  const { shows, board, watchList } = useCollection(listed, start);
  const { status, email, isBehind } = useAccount();
  const [name, setName] = useState(savedName);
  const [isNaming, setIsNaming] = useState(!savedName);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isStuck, setIsStuck] = useState(false);

  const byName = new Map(shows.map((show) => [show.name, show]));
  const watching = new Map(watchList.map((anime) => [`anime-${anime.id}`, { label: anime.title, href: `/anime?id=${anime.id}&from=watch` }]));
  const four = board.four.flatMap((one) => byName.get(one) ?? []);

  // Only the last thing about each show, and only while it's still true.
  const news = [...new Map([...lately].reverse().map((one) => [one.show, one])).values()]
    .sort((a, b) => Number(b.id) - Number(a.id))
    .flatMap(({ id, kind, show, at }) => {
      const on = byName.get(show);
      const grade = board.grades[show];
      if (kind === "watch") {
        const wanted = watching.get(show);
        return wanted ? [{ id, at, ...wanted, text: "Put on your watch list" }] : [];
      }
      if (!on) return [];
      const text = board.four.includes(show) ? "Put on Mt. Rushmore" : grade ? `Graded ${print(grade)}` : "Marked as seen";
      return [{ id, at, label: on.label, href: on.href, text }];
    })
    .slice(0, NEWS);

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
          {isNaming ? (
            <NameForm name={name} onDone={(next) => { setName(next); setIsNaming(false); }} />
          ) : (
            <>
              <h1>{name}</h1>
              <button type="button" className="quiet" onClick={() => setIsNaming(true)}>Change name</button>
            </>
          )}
        </header>

        <section aria-labelledby="next">
          <h2 id="next">Up next</h2>
          {watchList.length === 0 ? (
            <p>Nothing on your watch list yet. <Link href="/discover">Find something on Discover</Link></p>
          ) : (
            <>
              <ul className="covers">
                {watchList.slice(0, NEXT).map(({ id, title, cover }) => (
                  <li key={id}>
                    <Link href={`/anime?id=${id}&from=watch`}>
                      <span className="art"><Poster show={{ label: title, cover: { large: cover, extraLarge: cover } }} /></span>
                      <span className="name">{title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {watchList.length > NEXT && <Link href="/watch" className="all">Your whole watch list</Link>}
            </>
          )}
        </section>

        <section aria-labelledby="four">
          <h2 id="four">Mt. Rushmore</h2>
          {four.length === 0 ? (
            <p>Your best four go here. <Link href={shows.length > 0 ? "/" : "/pick"}>{shows.length > 0 ? "Pick them from your rankings" : "Add shows you’ve seen"}</Link></p>
          ) : (
            <>
              <ul className="covers best">
                {four.map((show) => (
                  <li key={show.name}>
                    <Link href={show.href}>
                      <span className="art"><Poster show={show} big /></span>
                      <span className="name">{show.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/" className="all">All your rankings</Link>
            </>
          )}
        </section>

        {news.length > 0 && (
          <section aria-labelledby="lately">
            <h2 id="lately">Lately</h2>
            <ul className="news">
              {news.map(({ id, href, label, text, at }) => (
                <li key={id}><Link href={href}>{label}</Link><span>{text}</span><time dateTime={at} suppressHydrationWarning>{when(at)}</time></li>
              ))}
            </ul>
          </section>
        )}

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
