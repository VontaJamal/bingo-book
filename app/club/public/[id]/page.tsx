import "../../../fonts";
import "../../../board/board.css";
import "../../../village/village.css";
import "../../club.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { clubHref, isKey, publicHref } from "../../../../lib/club";
import { HAS_ACCOUNTS } from "../../../../lib/site";
import { askFirst } from "../../ask-first";
import { Join } from "../../join";

export const metadata: Metadata = { title: "Join a public club", robots: { index: false } };
export const dynamic = "force-dynamic";

/** A public club, for someone who isn't in it. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!HAS_ACCOUNTS || !isKey(id)) notFound();
  const [{ auth }, { publicClubFor, standingOf }] = await Promise.all([import("../../../../lib/server/auth"), import("../../../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) await askFirst(session.user.id, publicHref(id));
  const [found, standing] = await Promise.all([publicClubFor(id, session?.user.id), session ? standingOf(session.user.id) : ("out" as const)]);
  if (found?.isMember) redirect(clubHref(id));
  return <Join here={publicHref(id)} how={{ do: "ask publicly", club: id }} found={found} standing={standing} />;
}
