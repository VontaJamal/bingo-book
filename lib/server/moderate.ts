import type { ModerateRequest } from "../../app/api/moderate/types";
import type { Standing } from "../../app/blocked/moderate";
import { isOwner } from "./auth";
import { keysOf, nearbyOf } from "./blocked";
import { db } from "./db";
import { settle } from "./reports";

/** Someone the owner can block. Null when there's nobody, or when it's an owner, so they can't lock themselves out. */
async function find(handle: string) {
  const user = await db.user.findUnique({
    where: { handle },
    include: { accounts: { select: { providerId: true, accountId: true } }, sessions: { select: { token: true, ipAddress: true, userAgent: true } }, blocked: true },
  });
  return user && !isOwner(user) ? user : null;
}

const toHeld = ({ isHeld, like, why }: { isHeld: boolean; like: string | null; why: string | null }): Standing["held"] =>
  isHeld ? { like: like ?? "", why: why as "browser" | "email" | "network" } : null;

export async function standingOf(handle: string): Promise<Standing | null> {
  const user = await find(handle);
  return user && { handle, name: user.name, blockedId: user.blocked?.id ?? null, held: user.blocked && toHeld(user.blocked) };
}

/** Does what the owner asked. The caller checks that it's them. False when there's nobody to do it to. */
export async function moderate(request: ModerateRequest): Promise<boolean> {
  if (request.action === "unblock") return (await db.blocked.deleteMany({ where: { id: request.id } })).count > 0;

  if (!("handle" in request)) return settle(request);

  const user = await find(request.handle);
  if (!user) return false;
  const userId = user.id;
  // Blocking ended their sign-ins, so for someone who's deleted after that, the browsers are only in the line from then.
  const about = {
    name: user.name,
    keys: [...new Set([...(user.blocked?.keys ?? []), ...keysOf(user)])],
    nearby: [...new Set([...(user.blocked?.nearby ?? []), ...nearbyOf(user.sessions)])],
    isHeld: false,
    like: null,
    why: null,
    // A held account's line is from when it was made.
    ...(user.blocked?.isHeld && { at: new Date() }),
  };
  await db.$transaction([
    db.blocked.upsert({ where: { userId }, create: { userId, ...about }, update: about }),
    // Everything they have goes with the account, and the line above stays.
    request.action === "delete" ? db.user.deleteMany({ where: { id: userId } }) : db.session.deleteMany({ where: { userId } }),
  ]);
  return true;
}

/** Everyone who's blocked or held, the last one first. Someone without a handle here doesn't have an account anymore. */
export async function blockedPeople(): Promise<(Omit<Standing, "handle"> & { handle: string | null })[]> {
  const rows = await db.blocked.findMany({
    where: { OR: [{ isHeld: false }, { user: { handle: { not: null } } }] },
    orderBy: { at: "desc" },
    include: { user: { select: { name: true, handle: true } } },
  });
  return rows.map((row) => ({ blockedId: row.id, name: row.user?.name ?? row.name, handle: row.user?.handle ?? null, held: toHeld(row) }));
}
