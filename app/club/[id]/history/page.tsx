import "../../../fonts";
import "../../../board/board.css";
import "../../../village/village.css";
import "../../club.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { clubHref, isKey } from "../../../../lib/club";
import { HAS_ACCOUNTS } from "../../../../lib/site";
import { History } from "./history";

export const metadata: Metadata = { title: "Everything the club has watched", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Every show a club has watched. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!HAS_ACCOUNTS || !isKey(id)) notFound();
  const [{ auth }, { historyFor }] = await Promise.all([import("../../../../lib/server/auth"), import("../../../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  const history = session && (await historyFor(id, session.user.id));
  // The club's own page knows what to do with everyone else.
  if (!history) redirect(clubHref(id));
  return <History id={id} {...history} />;
}
