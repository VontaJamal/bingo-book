import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { clubHref, isKey } from "../../../lib/club";
import { HAS_ACCOUNTS } from "../../../lib/site";

export interface ClubProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ round?: string | string[] }>;
}

const find = cache(async (id: string, round: string | null) => {
  if (!HAS_ACCOUNTS || !isKey(id)) notFound();
  const [{ auth }, { clubFor, inviteFor }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  const viewerId = session?.user.id;
  const club = viewerId ? await clubFor(id, viewerId, round) : null;
  if (club) return { club, open: null, viewerId };
  const open = await inviteFor({ id, isPublic: true }, viewerId);
  if (open && !open.isMember) return { club: null, open, viewerId };
  if (!session) redirect(`/sign-in?to=${clubHref(id)}`);
  notFound();
});

/** The club for the people in it, or what an open one says to everyone else. */
export async function findClub({ params, searchParams }: ClubProps) {
  const { round } = await searchParams;
  return find((await params).id, isKey(round) ? round : null);
}
