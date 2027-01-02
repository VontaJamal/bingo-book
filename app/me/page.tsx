import "../fonts";
import "../board/board.css";
import "../profile/profile.css";
import "../sign-in/sign-in.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { isTeen, isUnasked } from "../../lib/age";
import type { SavedCategory } from "../../lib/catalog";
import { forLanding } from "../../lib/landing";
import { SHOWS, START } from "../../lib/shows";
import { fromRow, NOTHING } from "../../lib/saved-data";
import { readReturn } from "../../lib/return";
import { HAS_ACCOUNTS } from "../../lib/site";
import { AskBorn } from "./ask-born";
import { Me } from "./me";
import { Onboarding } from "./onboarding/onboarding";

export const metadata: Metadata = { title: "Your profile" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; to?: string | string[] }> }) {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth, CONNECTABLE, isOwner }, { db }, { latelyOf, toProfile }, { villagersOf }, { familyOf }, { friendsOf }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/db"), import("../../lib/server/profile"), import("../../lib/server/connections"), import("../../lib/server/family"), import("../../lib/server/friends")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const user = await db.user.findUniqueOrThrow({ where: { id: session.user.id }, include: { accounts: { select: { providerId: true } }, collection: true, blocked: { select: { id: true } } } });
  if (user.born === null) return <AskBorn isNew={isUnasked(user)} />;
  const { error, to } = await searchParams;
  // They came from a page that sent them here to answer that first.
  const home = readReturn(to);
  if (home) redirect(home);

  // People see this name, so a last name from Google or Apple isn't suggested.
  const [suggested = ""] = user.name.trim().split(/\s+/);
  const ways = CONNECTABLE.map((way) => ({ way, isConnected: user.accounts.some(({ providerId }) => providerId === way) }));
  const copy = { email: user.email, isOwner: isOwner(user), saved: user.collection ? fromRow(user.collection) : NOTHING };
  const profile = toProfile(user);
  const { board, seen, watch, manga } = copy.saved;
  // Someone who has picks, or the list the site came with, has shown what they're into.
  const isEmpty = !board && !manga && seen.length + watch.length === 0;
  if (!copy.isOwner && (!profile || isEmpty)) {
    const { popular, kinds } = forLanding((await import("../../data/catalog.json")).default as unknown as Record<string, SavedCategory>);
    return <Onboarding email={user.email} suggested={suggested} profile={profile} isTeen={isTeen(user.born)} popular={popular} kinds={kinds} />;
  }

  const [lately, villagers, family, friends] = await Promise.all([latelyOf(user.id), villagersOf(user.id), familyOf(user), friendsOf(user.id)]);
  return <Me copy={copy} ways={ways} error={error} profile={profile} suggested={suggested} lately={lately} villagers={villagers} family={family} friends={friends} isTeen={isTeen(user.born)} listed={SHOWS} start={START} />;
}
