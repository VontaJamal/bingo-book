import "../fonts";
import "../board/board.css";
import "../profile/profile.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HAS_ACCOUNTS, profileHref } from "../../lib/site";
import { SiteNav } from "../site-nav";
import { LetBack, Moderate } from "./moderate";

export const metadata: Metadata = { title: "Blocked people", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Everyone the owner of the site blocked or deleted, and the way back. Nobody else gets this page. */
export default async function Page() {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth, isOwner }, { blockedPeople }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/moderate")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !isOwner(session.user)) notFound();
  const people = await blockedPeople();
  return (
    <div className="manga me">
      <SiteNav />
      <main>
        <header><h1>Blocked people</h1></header>
        {people.length === 0 && <p>Nobody is blocked. To block someone, open their profile.</p>}
        <ul className="blocked">
          {people.map(({ blockedId, name, handle }) => (
            <li key={blockedId}>
              {handle ? <Link href={profileHref(handle)}>{name}</Link> : <span>{name}</span>}
              {handle ? <Moderate name={name} handle={handle} blockedId={blockedId} isInList /> : blockedId && <LetBack id={blockedId} />}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
