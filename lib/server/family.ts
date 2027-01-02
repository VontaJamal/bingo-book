import { createHash, randomBytes, randomInt } from "node:crypto";
import type { Prisma } from "../../generated/prisma/client";
import { isGrown as isOldEnough, isTeen } from "../age";
import { type Family, type FamilyReply, type FamilyRequest, LINK_HOURS, MOST_KIDS, MOST_PARENTS, type Refusal, type Role } from "../family";
import { db } from "./db";
import { friendsOfKids } from "./friends";

type Tx = Prisma.TransactionClient;
type Born = { born: number | null };

const hash = (key: string) => createHash("sha256").update(key).digest("hex");
const no = (refused: Refusal): FamilyReply => ({ refused });
const HELD = { blocked: { select: { id: true } } } as const;

/** Someone who said when they were born, and is old enough. An account from before the question has to answer it first. */
const isGrown = ({ born }: Born) => isOldEnough(born);

/** One change at a time for each person, so two at once can't get past a limit. */
const hold = (tx: Tx, id: string) => tx.$queryRaw`SELECT id FROM "user" WHERE id = ${id} FOR UPDATE`;

/** Whether a kid lets this person see their profile. Only asked about someone who's under 18, so it ends by itself. */
export const isFamily = async (kidId: string, viewerId: string | undefined): Promise<boolean> =>
  !!viewerId && (await db.family.count({ where: { kidId, parentId: viewerId, acceptedAt: { not: null }, parent: { blocked: null } } })) > 0;

/** Who can see a kid's profile, for the line that says so. */
export const rolesOf = async (kidId: string): Promise<Role[]> =>
  (await db.family.findMany({ where: { kidId, acceptedAt: { not: null }, parent: { blocked: null } }, orderBy: { acceptedAt: "asc" }, select: { role: true } })).map(({ role }) => role as Role);

/** Everything about family links on someone's own page. */
export async function familyOf({ id, born }: Born & { id: string }): Promise<Family> {
  if (!isTeen(born)) {
    // They were a kid here before. It doesn't do anything anymore, so it doesn't stay.
    await db.family.deleteMany({ where: { kidId: id } });
    const rows = await db.family.findMany({
      where: { parentId: id, acceptedAt: { not: null }, kid: { blocked: null, handle: { not: null } } },
      orderBy: { acceptedAt: "asc" },
      select: { id: true, kid: { select: { id: true, name: true, handle: true, born: true } } },
    });
    const friends = await friendsOfKids(id, rows.flatMap(({ kid }) => (isTeen(kid.born) ? [kid.id] : [])));
    return { parents: [], waiting: null, kids: rows.flatMap(({ id, kid }) => (kid.handle && isTeen(kid.born) ? [{ id, name: kid.name, handle: kid.handle, friends: friends.get(kid.id) ?? [] }] : [])) };
  }
  const rows = await db.family.findMany({ where: { kidId: id, OR: [{ acceptedAt: { not: null }, parent: { blocked: null } }, { acceptedAt: null, endsAt: { gt: new Date() } }] }, orderBy: { createdAt: "asc" } });
  const open = rows.find(({ acceptedAt }) => !acceptedAt);
  return {
    parents: rows.flatMap(({ id, role, acceptedAt }) => (acceptedAt ? [{ id, role: role as Role, since: acceptedAt.toISOString() }] : [])),
    waiting: open ? { id: open.id, role: open.role as Role, endsAt: open.endsAt.toISOString() } : null,
    kids: [],
  };
}

/** What a link shows to a grown-up who's signed in. It never says whose it is before the kid has finished it. */
export type Opened = { is: "not for you" | "held" | "gone" | "new" } | { is: "opened"; code: string } | { is: "done"; name: string; handle: string };

export async function openedBy(viewer: Born & { id: string; blocked: unknown }, key: string): Promise<Opened> {
  if (!isGrown(viewer)) return { is: "not for you" };
  if (viewer.blocked) return { is: "held" };
  const row = await db.family.findUnique({ where: { key: hash(key) }, include: { kid: { select: { name: true, handle: true, born: true, blocked: { select: { id: true } } } } } });
  if (!row || !isTeen(row.kid.born) || row.kid.blocked || (row.parentId && row.parentId !== viewer.id)) return { is: "gone" };
  if (row.acceptedAt) return row.kid.handle ? { is: "done", name: row.kid.name, handle: row.kid.handle } : { is: "gone" };
  if (row.endsAt <= new Date()) return { is: "gone" };
  return row.code ? { is: "opened", code: row.code } : { is: "new" };
}

async function make(tx: Tx, me: string, role: Role): Promise<FamilyReply> {
  await hold(tx, me);
  const user = await tx.user.findUniqueOrThrow({ where: { id: me }, select: { born: true, handle: true, ...HELD } });
  if (!isTeen(user.born)) return no("not for you");
  if (user.blocked) return no("held");
  if (!user.handle) return no("no name");
  // One link at a time, so a new one also stops the one before. Everyone's old ones go too.
  await tx.family.deleteMany({ where: { acceptedAt: null, OR: [{ kidId: me }, { endsAt: { lt: new Date() } }] } });
  if ((await tx.family.count({ where: { kidId: me } })) >= MOST_PARENTS) return no("too many");
  const key = randomBytes(24).toString("base64url");
  await tx.family.create({ data: { kidId: me, role, key: hash(key), endsAt: new Date(Date.now() + LINK_HOURS * 3_600_000) } });
  return { key };
}

/** The first grown-up who opens a link uses it up. All they get is numbers, which only help when the kid hears them. */
async function open(tx: Tx, me: string, key: string): Promise<FamilyReply> {
  await hold(tx, me);
  const user = await tx.user.findUniqueOrThrow({ where: { id: me }, select: { born: true, ...HELD } });
  if (!isGrown(user)) return no("not for you");
  if (user.blocked) return no("held");
  const now = new Date();
  const row = await tx.family.findUnique({ where: { key: hash(key) }, include: { kid: { select: { born: true, ...HELD } } } });
  if (!row || row.acceptedAt || row.endsAt <= now || !isTeen(row.kid.born) || row.kid.blocked) return no("gone");
  if (row.parentId) return row.parentId === me ? {} : no("gone");
  if (await tx.family.count({ where: { kidId: row.kidId, parentId: me } })) return no("already");
  if ((await tx.family.count({ where: { parentId: me, OR: [{ acceptedAt: { not: null } }, { endsAt: { gt: now } }] } })) >= MOST_KIDS) return no("too many");
  // Two people can press at once, so the database decides who was first.
  const { count } = await tx.family.updateMany({ where: { id: row.id, parentId: null }, data: { parentId: me, code: `${randomInt(1_000_000)}`.padStart(6, "0") } });
  return count ? {} : no("gone");
}

/** The kid typed the numbers from their parent's screen, so this is the person they meant. */
async function finish(tx: Tx, me: string, code: string): Promise<FamilyReply> {
  const user = await tx.user.findUniqueOrThrow({ where: { id: me }, select: { born: true, ...HELD } });
  if (!isTeen(user.born)) return no("not for you");
  if (user.blocked) return no("held");
  const now = new Date();
  const pending = { kidId: me, acceptedAt: null, endsAt: { gt: now } };
  if (!(await tx.family.count({ where: pending }))) return no("gone");
  const { count } = await tx.family.updateMany({ where: { ...pending, code, parent: { blocked: null } }, data: { acceptedAt: now, code: null } });
  return count ? {} : no("wrong code");
}

export function changeFamily(me: string, ask: FamilyRequest): Promise<FamilyReply> {
  return db.$transaction(async (tx): Promise<FamilyReply> => {
    if (ask.do === "make") return make(tx, me, ask.role);
    if (ask.do === "open") return open(tx, me, ask.key);
    if (ask.do === "finish") return finish(tx, me, ask.code);
    await tx.family.deleteMany({ where: { id: ask.id, OR: [{ kidId: me }, { parentId: me }] } });
    return {};
  });
}
