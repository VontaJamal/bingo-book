import type { ModerateRequest } from "../../app/api/moderate/types";
import type { Standing } from "../../app/blocked/moderate";
import { isOwner } from "./auth";
import { keysOf } from "./blocked";
import { db } from "./db";

/** Someone the owner can block. Null when there's nobody, or when it's an owner, so they can't lock themselves out. */
async function find(handle: string) {
  const user = await db.user.findUnique({ where: { handle }, include: { accounts: { select: { providerId: true, accountId: true } }, blocked: { select: { id: true } } } });
  return user && !isOwner(user) ? user : null;
}

export async function standingOf(handle: string): Promise<Standing | null> {
  const user = await find(handle);
  return user && { handle, name: user.name, blockedId: user.blocked?.id ?? null };
}

/** Does what the owner asked. The caller checks that it's them. False when there's nobody to do it to. */
export async function moderate(request: ModerateRequest): Promise<boolean> {
  if (request.action === "unblock") return (await db.blocked.deleteMany({ where: { id: request.id } })).count > 0;

  const user = await find(request.handle);
  if (!user) return false;
  const userId = user.id;
  const about = { name: user.name, keys: keysOf(user) };
  await db.$transaction([
    db.blocked.upsert({ where: { userId }, create: { userId, ...about }, update: about }),
    // Everything they have goes with the account, and the line above stays.
    request.action === "delete" ? db.user.deleteMany({ where: { id: userId } }) : db.session.deleteMany({ where: { userId } }),
  ]);
  return true;
}

/** Everyone who's blocked, the last one first. Someone without a handle here doesn't have an account anymore. */
export async function blockedPeople(): Promise<(Omit<Standing, "handle"> & { handle: string | null })[]> {
  const rows = await db.blocked.findMany({ orderBy: { at: "desc" }, include: { user: { select: { name: true, handle: true } } } });
  return rows.map(({ id, name, user }) => ({ blockedId: id, name: user?.name ?? name, handle: user?.handle ?? null }));
}
