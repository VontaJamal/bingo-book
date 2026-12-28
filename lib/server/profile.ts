import type { ProfileReply, ProfileRequest } from "../../app/api/profile/types";
import type { Lately } from "../../app/profile/parts";
import { EMPTY } from "../board";
import { toHandle } from "../handle";
import { fromRow, NOTHING } from "../saved-data";
import { collect, nameOf, SHOWS, START } from "../shows";
import { isOwner } from "./auth";
import { db } from "./db";
import { syncTaste } from "./taste";
import { forOthers } from "./titles";
import { isWatching } from "../watching";

const RECENT = 30;

export const toProfile = ({ name, handle, code, isPrivate, isListed }: Omit<ProfileReply, "handle"> & { handle: string | null }): ProfileReply | null =>
  handle ? { name, handle, code, isPrivate, isListed } : null;

/** Saves what changed. The first name someone picks also decides their handle. Null when they have no name yet. */
export async function changeProfile(id: string, change: ProfileRequest): Promise<ProfileReply | null> {
  // Going private also takes them out of the Village, so going public again doesn't put them back without asking.
  const data = change.isPrivate ? { ...change, isListed: false } : change;
  const user = await db.user.update({ where: { id }, data });
  if (data.isListed !== undefined) await syncTaste(id);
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

/** What someone's profile shows to `viewerId`: "private" when it isn't theirs to see, null when there's nobody. Someone who's blocked is only there for `canModerate`. */
export async function profileFor(handle: string, viewerId: string | undefined, canModerate = false) {
  const user = await db.user.findUnique({ where: { handle }, include: { collection: true, blocked: { select: { id: true } } } });
  if (!user || (user.blocked && !canModerate)) return null;
  if (user.isPrivate && user.id !== viewerId) return "private" as const;

  const [saved = NOTHING] = user.collection ? await forOthers([fromRow(user.collection)]) : [];
  const { shows, board } = isOwner(user) ? collect(SHOWS, START, saved) : collect([], EMPTY, saved);
  const { out: _, ...inPublic } = board;
  // Names from a browser can be any words, so only the ones that are really on here go along.
  const names = new Set([...shows.map(({ name }) => name), ...saved.watch.map(({ id }) => nameOf(id))]);
  return {
    name: user.name,
    isMine: user.id === viewerId,
    isListed: user.isListed,
    shows,
    board: inPublic,
    // Field by field, so nothing that's added for its owner ends up in public.
    watch: saved.watch.map((one) => {
      const { id, title, cover, color, year, starts, isSequel } = one;
      return { id, title, cover, color, year, ...(starts && { starts }), isSequel, isStarted: isWatching(one) };
    }).reverse(),
    lately: (await latelyOf(user.id)).filter(({ show }) => names.has(show)),
  };
}
