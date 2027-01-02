import "../../fonts";
import "../../board/board.css";
import "../../sign-in/sign-in.css";
import "../family.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { familyHref, isKey } from "../../../lib/family";
import { HAS_ACCOUNTS } from "../../../lib/site";
import { Opened } from "./opened";

export const metadata: Metadata = { title: "Family link", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

/** What a parent opens. Looking at it doesn't use it up, because apps open links by themselves to show what's there. */
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!HAS_ACCOUNTS || !isKey(key)) notFound();
  const [{ auth }, { db }, { openedBy }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/db"), import("../../../lib/server/family")]);
  const session = await auth.api.getSession({ headers: await headers() });
  // Without an account, it doesn't even say whether the link is real.
  if (!session) return <Opened link={familyHref(key)} linkKey={key} opened={{ is: "out" }} />;
  const user = await db.user.findUniqueOrThrow({ where: { id: session.user.id }, select: { id: true, born: true, blocked: { select: { id: true } } } });
  if (user.born === null) redirect(`/me?to=${familyHref(key)}`);
  return <Opened link={familyHref(key)} linkKey={key} opened={await openedBy(user, key)} />;
}
