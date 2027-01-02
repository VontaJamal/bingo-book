import "../../../fonts";
import "../../../board/board.css";
import "../../../village/village.css";
import "../../club.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { isKey } from "../../../../lib/club";
import { HAS_ACCOUNTS } from "../../../../lib/site";
import { Past } from "./past";

export const metadata: Metadata = { title: "A club you were in", robots: { index: false } };
export const dynamic = "force-dynamic";

/** A club someone was in, only for them. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!HAS_ACCOUNTS || !isKey(id)) notFound();
  const [{ auth }, { pastClubFor }] = await Promise.all([import("../../../../lib/server/auth"), import("../../../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in?to=/club");
  return <Past club={(await pastClubFor(id, session.user.id)) ?? notFound()} />;
}
