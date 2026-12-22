import "../fonts";
import "../board/board.css";
import "../profile/profile.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SHOWS, START } from "../../lib/shows";
import { HAS_ACCOUNTS } from "../../lib/site";
import { Me } from "./me";

export const metadata: Metadata = { title: "Your profile" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth, CONNECTABLE }, { db }, { latelyOf, toProfile }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/db"), import("../../lib/server/profile")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const user = await db.user.findUniqueOrThrow({ where: { id: session.user.id }, include: { accounts: { select: { providerId: true } } } });
  // People see this name, so a last name from Google or Apple isn't suggested.
  const [suggested = ""] = user.name.trim().split(/\s+/);
  const ways = CONNECTABLE.map((way) => ({ way, isConnected: user.accounts.some(({ providerId }) => providerId === way) }));
  return <Me ways={ways} error={(await searchParams).error} profile={toProfile(user)} suggested={suggested} lately={await latelyOf(user.id)} listed={SHOWS} start={START} />;
}
