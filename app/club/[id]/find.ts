import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { type ClubCard, clubHref, isKey, pastHref, publicHref } from "../../../lib/club";
import { HAS_ACCOUNTS } from "../../../lib/site";
import { askFirst } from "../ask-first";

export interface ClubProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ round?: string | string[]; check?: string | string[] }>;
}

const find = cache(async (id: string, round: string | null, wantsCheck: boolean) => {
  if (!HAS_ACCOUNTS || !isKey(id)) notFound();
  const [{ auth }, { clubFor, isPublicClub, pastClubFor }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect(`/sign-in?to=${clubHref(id)}`);
  await askFirst(session.user.id, clubHref(id));
  // The same answer whether there's no such club or they're not in it.
  const club = await clubFor(id, session.user.id, round, wantsCheck);
  if (club) return club;
  // Someone with the page still open when it ended, or with an old link.
  if (await pastClubFor(id, session.user.id)) redirect(pastHref(id));
  // Its own address, sent to someone who isn't in it yet.
  if (await isPublicClub(id)) redirect(publicHref(id));
  notFound();
});

/** The club, for the people in it. For everyone else there's nothing here. */
export async function findClub({ params, searchParams }: ClubProps) {
  const { round, check } = await searchParams;
  return find((await params).id, isKey(round) ? round : null, check === "yes");
}

/** All of their clubs, to go from one to the next. */
export async function findClubs(): Promise<ClubCard[]> {
  const [{ auth }, { clubsOf }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  return session ? clubsOf(session.user.id) : [];
}
