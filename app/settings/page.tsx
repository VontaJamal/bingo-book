import "../fonts";
import "../board/board.css";
import "../profile/profile.css";
import "./settings.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { isTeen } from "../../lib/age";
import { HAS_ACCOUNTS } from "../../lib/site";
import { Settings } from "./settings";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth, CONNECTABLE, isOwner }, { db }, { toProfile }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/db"), import("../../lib/server/profile")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const user = await db.user.findUniqueOrThrow({ where: { id: session.user.id }, include: { accounts: { select: { providerId: true } }, blocked: { select: { id: true } } } });
  // They say when they were born first, and that's asked there.
  if (user.born === null) redirect("/me");
  const ways = CONNECTABLE.map((way) => ({ way, isConnected: user.accounts.some(({ providerId }) => providerId === way) }));
  const { error } = await searchParams;
  return <Settings email={user.email} profile={toProfile(user)} isTeen={isTeen(user.born)} isOwner={isOwner(user)} ways={ways} error={[error].flat()[0]} />;
}
