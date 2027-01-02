import "../../../fonts";
import "../../../board/board.css";
import "../../../village/village.css";
import "../../club.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { clubHref, inviteHref, isKey } from "../../../../lib/club";
import { HAS_ACCOUNTS } from "../../../../lib/site";
import { askFirst } from "../../ask-first";
import { Join } from "../../join";

export const metadata: Metadata = { title: "Join a club", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

/** An invite someone was sent. */
export default async function Page({ params }: { params: Promise<{ invite: string }> }) {
  const { invite } = await params;
  if (!HAS_ACCOUNTS || !isKey(invite)) notFound();
  const [{ auth }, { inviteFor, standingOf }] = await Promise.all([import("../../../../lib/server/auth"), import("../../../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) await askFirst(session.user.id, inviteHref(invite));
  const [found, standing] = await Promise.all([inviteFor(invite, session?.user.id), session ? standingOf(session.user.id) : ("out" as const)]);
  if (found?.isMember) redirect(clubHref(found.id));
  return <Join here={inviteHref(invite)} how={{ do: "ask", invite }} found={found} standing={standing} />;
}
