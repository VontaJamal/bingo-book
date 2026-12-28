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
  const [{ auth }, { clubFor }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/club")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect(`/sign-in?to=${clubHref(id)}`);
  // The same answer whether there's no such club or they're not in it.
  return (await clubFor(id, session.user.id, round)) ?? notFound();
});

/** The club, for the people in it. For everyone else there's nothing here. */
export async function findClub({ params, searchParams }: ClubProps) {
  const { round } = await searchParams;
  return find((await params).id, isKey(round) ? round : null);
}
