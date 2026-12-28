import "../fonts";
import "../board/board.css";
import "../profile/profile.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HAS_ACCOUNTS, profileHref } from "../../lib/site";
import type { blockedPeople } from "../../lib/server/moderate";
import { SiteNav } from "../site-nav";
import { LetBack, Moderate } from "./moderate";

export const metadata: Metadata = { title: "Blocked people", robots: { index: false } };
export const dynamic = "force-dynamic";

const List = ({ people }: { people: Awaited<ReturnType<typeof blockedPeople>> }) => (
  <ul className="blocked">
    {people.map(({ handle, ...one }) => (
      <li key={one.blockedId}>
        {handle ? <Link href={profileHref(handle)}>{one.name}</Link> : <span>{one.name}</span>}
        {handle ? <Moderate {...one} handle={handle} isInList /> : one.blockedId && <LetBack id={one.blockedId} />}
      </li>
    ))}
  </ul>
);

/** Everyone the owner of the site blocked or deleted, and the way back. Nobody else gets this page. */
export default async function Page() {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth, isOwner }, moderation] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/moderate")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !isOwner(session.user)) notFound();
  const people = await moderation.blockedPeople();
  const held = people.filter((one) => one.held);
  const blocked = people.filter((one) => !one.held);
  return (
    <div className="manga me">
      <SiteNav />
      <main>
        <header><h1>Blocked people</h1></header>
        {held.length > 0 && (
          <section aria-labelledby="waiting">
            <h2 id="waiting">Waiting for you</h2>
            <List people={held} />
          </section>
        )}
        {people.length === 0 && <p>Nobody is blocked. To block someone, open their profile.</p>}
        {blocked.length > 0 && (
          <section aria-labelledby="blocked">
            <h2 id="blocked">Blocked</h2>
            <List people={blocked} />
          </section>
        )}
      </main>
    </div>
  );
}
