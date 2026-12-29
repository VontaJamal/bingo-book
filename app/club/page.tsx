import "../fonts";
import "../board/board.css";
import "../village/village.css";
import "./club.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { HAS_ACCOUNTS } from "../../lib/site";
import { AllClubs } from "./all-clubs";

export const metadata: Metadata = { title: "Anime clubs", description: "Watch the same show as your friends or family, then see what everyone thought." };
export const dynamic = "force-dynamic";

/** Every club someone runs or is in. */
export default async function Page() {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth }, { clubStatusOf }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  return <AllClubs clubs={session && (await clubStatusOf(session.user.id))} />;
}
