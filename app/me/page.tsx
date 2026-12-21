import "../fonts";
import "../board/board.css";
import "./me.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SHOWS, START } from "../../lib/shows";
import { HAS_ACCOUNTS } from "../../lib/site";
import { type Lately, Me } from "./me";

export const metadata: Metadata = { title: "Your profile" };
export const dynamic = "force-dynamic";

const RECENT = 30;

export default async function Page() {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth }, { db }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/db")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const rows = await db.activity.findMany({ where: { userId: session.user.id }, orderBy: { id: "desc" }, take: RECENT });
  const lately = rows.map(({ id, kind, show, at }): Lately => ({ id: `${id}`, kind: kind as Lately["kind"], show, at: at.toISOString() }));
  return <Me name={session.user.name} lately={lately} listed={SHOWS} start={START} />;
}
