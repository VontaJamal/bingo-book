import "../../fonts";
import "../../board/board.css";
import "../../profile/profile.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { SPOTS } from "../../../lib/board";
import { HAS_ACCOUNTS, SITE_NAME } from "../../../lib/site";
import { SiteNav } from "../../site-nav";
import { Profile } from "./profile";

interface Props {
  params: Promise<{ handle: string }>;
}

export const dynamic = "force-dynamic";

const find = cache(async (handle: string) => {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth }, { profileFor }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/profile")]);
  const session = await auth.api.getSession({ headers: await headers() });
  return (await profileFor(handle, session?.user.id)) ?? notFound();
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await find((await params).handle);
  if (profile === "private") return { title: "Private profile", robots: { index: false } };
  const title = `${profile.name}: anime rankings`;
  const four = profile.board.four.flatMap((name) => profile.shows.find((show) => show.name === name)?.label ?? []);
  const description = four.length > 0 ? `Mt. Rushmore: ${four.join(", ")}` : "Every anime they've seen, graded.";
  // A profile that isn't in the Village is only for whoever has the link.
  const isOnPeople = profile.isListed && four.length === SPOTS;
  return { title, description, openGraph: { title, description, siteName: SITE_NAME }, ...(!isOnPeople && { robots: { index: false } }) };
}

/** Someone's profile, as other people see it. */
export default async function Page({ params }: Props) {
  const profile = await find((await params).handle);
  if (profile !== "private") return <Profile {...profile} />;
  return (
    <div className="manga me">
      <SiteNav />
      <main className="private">
        <h1>This profile is private</h1>
        <Link href="/rankings" className="all">Go to your own rankings</Link>
      </main>
    </div>
  );
}
