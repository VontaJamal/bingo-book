import "../fonts";
import "../board/board.css";
import "../village/village.css";
import "./club.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { HAS_ACCOUNTS } from "../../lib/site";
import { StartClub } from "./start-club";

export const metadata: Metadata = { title: "Start an anime club", description: "Watch the same show as your friends or family, then see what everyone thought." };
export const dynamic = "force-dynamic";

export default async function Page() {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth }, { standingOf }, { SHORT_SHOWS }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/club"), import("../../lib/server/club-shows")]);
  const session = await auth.api.getSession({ headers: await headers() });
  return <StartClub shows={SHORT_SHOWS} standing={session ? await standingOf(session.user.id) : "out"} />;
}
