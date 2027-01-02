import "../../fonts";
import "../../board/board.css";
import "../../sign-in/sign-in.css";
import "../../family/family.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { isKey } from "../../../lib/family";
import { friendsHref } from "../../../lib/friends";
import { HAS_ACCOUNTS } from "../../../lib/site";
import { Opened } from "./opened";

export const metadata: Metadata = { title: "Friend link", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

/** What a friend opens. They only get numbers after a press, because apps open links by themselves to show what is there. */
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!HAS_ACCOUNTS || !isKey(key)) notFound();
  const [{ auth }, { db }, { openedBy }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/db"), import("../../../lib/server/friends")]);
  const session = await auth.api.getSession({ headers: await headers() });
  // Without an account, it doesn't even say whether the link is real.
  if (!session) return <Opened link={friendsHref(key)} linkKey={key} opened={{ is: "out" }} />;
  const user = await db.user.findUniqueOrThrow({ where: { id: session.user.id }, select: { born: true } });
  if (user.born === null) redirect(`/me?to=${friendsHref(key)}`);
  return <Opened link={friendsHref(key)} linkKey={key} opened={await openedBy(session.user.id, key)} />;
}
