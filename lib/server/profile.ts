import type { ProfileReply, ProfileRequest } from "../../app/api/profile/types";
import type { Lately } from "../../app/profile/parts";
import { EMPTY, restore } from "../board";
import { toHandle } from "../handle";
import { NOTHING, type Saved } from "../saved-data";
import { nameOf, SHOWS, START, toShow } from "../shows";
import { isOwner } from "./auth";
import { db } from "./db";

const RECENT = 30;

export const toProfile = ({ name, handle, isPrivate }: { name: string; handle: string | null; isPrivate: boolean }): ProfileReply | null =>
  handle ? { name, handle, isPrivate } : null;

/** Saves what changed. The first name someone picks also decides their handle. Null when they have no name yet. */
export async function changeProfile(id: string, change: ProfileRequest): Promise<ProfileReply | null> {
  const user = await db.user.update({ where: { id }, data: change });
  if (user.handle || change.name === undefined) return toProfile(user);

  // Two people can ask for the same one at once, so the database decides who gets it.
  for (let tries = 0; tries < 20; tries++) {
    const handle = toHandle(change.name, tries);
    if (await db.user.findUnique({ where: { handle }, select: { id: true } })) continue;
    try {
      return toProfile(await db.user.update({ where: { id }, data: { handle } }));
    } catch (error) {
      if ((error as { code?: string }).code !== "P2002") throw error;
    }
  }
  throw new Error("No free handle");
}

export async function latelyOf(userId: string): Promise<Lately[]> {
  const rows = await db.activity.findMany({ where: { userId }, orderBy: { id: "desc" }, take: RECENT });
  return rows.map(({ id, kind, show, at }) => ({ id: `${id}`, kind: kind as Lately["kind"], show, at: at.toISOString() }));
}

/** What someone's profile shows to `viewerId`: "private" when it isn't theirs to see, null when there's nobody. */
export async function profileFor(handle: string, viewerId: string | undefined) {
  const user = await db.user.findUnique({ where: { handle }, include: { collection: true } });
  if (!user) return null;
  if (user.isPrivate && user.id !== viewerId) return "private" as const;

  const saved = (user.collection ?? NOTHING) as unknown as Saved;
  const listed = isOwner(user) ? SHOWS : [];
  const onList = new Set(listed.filter((show) => !show.isFranchise).map((show) => show.cover?.id));
  const added = saved.seen.filter(({ id }) => !onList.has(id));
  return {
    name: user.name,
    isMine: user.id === viewerId,
    shows: [...listed, ...added.map(toShow)],
    board: restore(isOwner(user) ? START : EMPTY, saved.board, added.map(({ id }) => nameOf(id))),
    watch: [...saved.watch].reverse(),
    lately: await latelyOf(user.id),
  };
}
