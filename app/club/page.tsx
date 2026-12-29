import "../fonts";
import "../board/board.css";
import "../village/village.css";
import "./club.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { HAS_ACCOUNTS } from "../../lib/site";
import { AllClubs } from "./all-clubs";
import { Idea } from "./ideas/ideas";

export const metadata: Metadata = { title: "Anime clubs", description: "Watch the same show as your friends or family, then see what everyone thought." };
export const dynamic = "force-dynamic";

/** Every club someone runs or is in. */
export default async function Page({ searchParams }: { searchParams: Promise<{ idea?: string }> }) {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth }, { clubStatusOf }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  const { idea } = await searchParams;
  if (idea === "1" || idea === "2" || idea === "3") return <Idea which={Number(idea) as 1 | 2 | 3} isIn={!!session} />;
  return <AllClubs clubs={session && (await clubStatusOf(session.user.id))} />;
}
