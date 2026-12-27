import "../../../fonts";
import "../../../board/board.css";
import "../../../village/village.css";
import "../../club.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { clubHref, isKey } from "../../../../lib/club";
import { HAS_ACCOUNTS } from "../../../../lib/site";
import { Join } from "../../join";

export const metadata: Metadata = { title: "Join an anime club", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

/** An invite someone was sent. */
export default async function Page({ params }: { params: Promise<{ invite: string }> }) {
  const { invite } = await params;
  if (!HAS_ACCOUNTS || !isKey(invite)) notFound();
  const [{ auth }, { inviteFor }, { db }] = await Promise.all([import("../../../../lib/server/auth"), import("../../../../lib/server/club"), import("../../../../lib/server/db")]);
  const session = await auth.api.getSession({ headers: await headers() });
  const [found, user] = await Promise.all([inviteFor({ invite }, session?.user.id), session && db.user.findUnique({ where: { id: session.user.id }, select: { handle: true } })]);
  if (found?.isMember) redirect(clubHref(found.id));
  return <Join invite={invite} club={found} isIn={!!user} hasName={!!user?.handle} />;
}
