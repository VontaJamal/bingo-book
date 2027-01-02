import { createHash, randomBytes, randomInt } from "node:crypto";
import type { Prisma } from "../../generated/prisma/client";
import { ageOf, isTeen, YOUNGEST } from "../age";
import { pairOf } from "../connection";
import type { KidsFriend } from "../family";
import { type Friends, type FriendsReply, type FriendsRequest, LINK_HOURS, MOST_FRIENDS, MOST_OPEN, type Refusal } from "../friends";
import { db } from "./db";

type Tx = Prisma.TransactionClient;

const hash = (key: string) => createHash("sha256").update(key).digest("hex");
const no = (refused: Refusal): FriendsReply => ({ refused });

/** All it takes to know whether someone can have friends here. */
const PERSON = {
  id: true, name: true, handle: true, born: true,
  blocked: { select: { id: true } },
  parents: { where: { acceptedAt: { not: null }, parent: { blocked: null } }, select: { parentId: true } },
} as const;
const BOTH = { first: { select: PERSON }, second: { select: PERSON } } as const;
type Person = Prisma.UserGetPayload<{ select: typeof PERSON }>;
type Row = Prisma.FriendGetPayload<{ include: typeof BOTH }>;

/** Why someone can't have friends here, or null. Only people under 18 can, and the few younger than 13 only with a parent who's connected. */
function whyNot({ born, blocked, handle, parents }: Person): Refusal | null {
  if (born === null || !isTeen(born)) return "not for you";
  if (blocked) return "held";
  if (!handle) return "no name";
  return ageOf(born) < YOUNGEST && parents.length === 0 ? "parent first" : null;
}

const among = (ids: string[]) => ({ OR: [{ a: { in: ids } }, { b: { in: ids } }] });
const otherOf = (row: Row, id: string) => (row.a === id ? row.second : row.first);

/** A parent's no counts for as long as they're connected to one of the two. */
const isStopped = ({ stoppedBy, first, second }: Row) => !!stoppedBy && [...first.parents, ...second.parents].some(({ parentId }) => parentId === stoppedBy);

/** Both are checked each time, so it ends by itself when one of them turns 18 or is blocked. */
const isOn = (row: Row) => !!row.acceptedAt && !isStopped(row) && !whyNot(row.first) && !whyNot(row.second);

const rowsOf = async (id: string): Promise<Row[]> =>
  (await db.friend.findMany({ where: { acceptedAt: { not: null }, ...among([id]) }, include: BOTH, orderBy: { acceptedAt: "asc" } })).filter(isOn);

/** Whether two people under 18 can see each other's profile. */
export async function areFriends(one: string, other: string | undefined): Promise<boolean> {
  if (!other || one === other) return false;
  const row = await db.friend.findUnique({ where: { a_b: pairOf(one, other) }, include: BOTH });
  return !!row && isOn(row);
}

export const friendIdsOf = async (id: string): Promise<Set<string>> => new Set((await rowsOf(id)).map((row) => otherOf(row, id).id));

/** Everything about friends on someone's own page. Null for someone who's 18 or never said when they were born. */
export async function friendsOf(id: string): Promise<Friends | null> {
  const me = await db.user.findUniqueOrThrow({ where: { id }, select: { ...PERSON, friendLink: true } });
  const why = whyNot(me);
  if (why === "not for you") {
    // They were a kid here before. It doesn't do anything anymore, so it doesn't stay.
    await db.$transaction([db.friend.deleteMany({ where: among([id]) }), db.friendLink.deleteMany({ where: { userId: id } })]);
    return null;
  }
  const rows = await rowsOf(id);
  return {
    friends: rows.map((row) => ({ id: row.id, name: otherOf(row, id).name, handle: otherOf(row, id).handle! })),
    link: me.friendLink && me.friendLink.endsAt > new Date() ? { endsAt: me.friendLink.endsAt.toISOString() } : null,
    needsParent: why === "parent first",
  };
}

/** The friends of each of a parent's kids: names and nothing else. The ones this parent stopped are in it, to take that back. */
export async function friendsOfKids(parentId: string, kids: string[]): Promise<Map<string, KidsFriend[]>> {
  if (kids.length === 0) return new Map();
  const rows = await db.friend.findMany({ where: { acceptedAt: { not: null }, ...among(kids) }, include: BOTH, orderBy: { acceptedAt: "asc" } });
  return new Map(kids.map((kid) => [kid, rows.flatMap((row) => {
    const isMine = row.stoppedBy === parentId;
    return (row.a === kid || row.b === kid) && (isMine || isOn(row)) ? [{ id: row.id, name: otherOf(row, kid).name, isStopped: isMine }] : [];
  })]));
}

/** What a link shows to someone who's signed in. It never says whose it is before the numbers were typed. */
export type Opened = { is: "not for you" | "no name" | "held" | "parent first" | "yours" | "gone" | "stopped" | "new" } | { is: "opened"; code: string } | { is: "done"; name: string; handle: string };

export async function openedBy(id: string, key: string): Promise<Opened> {
  const [me, link] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id }, select: PERSON }),
    db.friendLink.findUnique({ where: { key: hash(key) }, include: { user: { select: PERSON } } }),
  ]);
  const why = whyNot(me);
  if (why) return { is: why as "held" };
  const now = new Date();
  if (!link || link.endsAt <= now || whyNot(link.user)) return { is: "gone" };
  if (link.userId === id) return { is: "yours" };
  const row = await db.friend.findUnique({ where: { a_b: pairOf(id, link.userId) }, include: BOTH });
  if (!row) return { is: "new" };
  if (isStopped(row)) return { is: "stopped" };
  if (isOn(row)) return { is: "done", name: link.user.name, handle: link.user.handle! };
  return row.code && row.makerId === link.userId && row.endsAt > now ? { is: "opened", code: row.code } : { is: "new" };
}

/** One change at a time for each person, so two at once can't get past a limit. Always in the same order, so two people never wait for each other. */
async function hold(tx: Tx, ...ids: string[]): Promise<void> {
  for (const id of ids.sort()) await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${id} FOR UPDATE`;
}

const countOf = (tx: Tx, id: string) => tx.friend.count({ where: { acceptedAt: { not: null }, stoppedBy: null, ...among([id]) } });

async function make(tx: Tx, me: string): Promise<FriendsReply> {
  await hold(tx, me);
  const why = whyNot(await tx.user.findUniqueOrThrow({ where: { id: me }, select: PERSON }));
  if (why) return no(why);
  // A new link stops the one before, with the numbers that came from it. Everyone's old ones go too.
  const old = { lt: new Date() };
  await tx.friend.deleteMany({ where: { acceptedAt: null, OR: [{ makerId: me }, { endsAt: old }] } });
  await tx.friendLink.deleteMany({ where: { OR: [{ userId: me }, { endsAt: old }] } });
  if ((await countOf(tx, me)) >= MOST_FRIENDS) return no("too many");
  const key = randomBytes(24).toString("base64url");
  await tx.friendLink.create({ data: { userId: me, key: hash(key), endsAt: new Date(Date.now() + LINK_HOURS * 3_600_000) } });
  return { key };
}

/** Everyone who opens a link gets numbers of their own. They only help when the one who made it hears them and types them. */
async function open(tx: Tx, me: string, key: string): Promise<FriendsReply> {
  const find = () => tx.friendLink.findUnique({ where: { key: hash(key) }, include: { user: { select: PERSON } } });
  const maker = (await find())?.userId;
  await hold(tx, ...(maker && maker !== me ? [me, maker] : [me]));
  const why = whyNot(await tx.user.findUniqueOrThrow({ where: { id: me }, select: PERSON }));
  if (why) return no(why);
  // It may have been stopped while this waited.
  const link = await find();
  const now = new Date();
  if (!link || link.endsAt <= now || whyNot(link.user)) return no("gone");
  if (link.userId === me) return no("yours");
  const pair = pairOf(me, link.userId);
  const row = await tx.friend.findUnique({ where: { a_b: pair }, include: BOTH });
  if (row && isStopped(row)) return no("stopped");
  if (row && isOn(row)) return no("already");
  if (row && !row.acceptedAt && row.makerId === link.userId && row.endsAt > now) return {};

  const waiting = await tx.friend.findMany({ where: { makerId: link.userId, acceptedAt: null, endsAt: { gt: now } }, select: { code: true } });
  if (waiting.length >= MOST_OPEN || (await countOf(tx, me)) >= MOST_FRIENDS) return no("too many");
  // No two people with the same link have the same numbers, or the wrong one could get in.
  let code: string;
  do code = `${randomInt(1_000_000)}`.padStart(6, "0"); while (waiting.some((one) => one.code === code));
  const data = { makerId: link.userId, code, endsAt: link.endsAt, acceptedAt: null, stoppedBy: null };
  await tx.friend.upsert({ where: { a_b: pair }, create: { ...pair, ...data }, update: data });
  return {};
}

/** Whoever made the link typed the numbers from their friend's screen, so this is the person they meant. */
async function finish(tx: Tx, me: string, code: string): Promise<FriendsReply> {
  await hold(tx, me);
  const why = whyNot(await tx.user.findUniqueOrThrow({ where: { id: me }, select: PERSON }));
  if (why) return no(why);
  const now = new Date();
  if (!(await tx.friendLink.count({ where: { userId: me, endsAt: { gt: now } } }))) return no("gone");
  const row = await tx.friend.findFirst({ where: { makerId: me, code, acceptedAt: null, endsAt: { gt: now } }, include: BOTH });
  const other = row && otherOf(row, me);
  if (!row || !other || whyNot(other)) return no("wrong code");
  if (Math.max(await countOf(tx, me), await countOf(tx, other.id)) >= MOST_FRIENDS) return no("too many");
  await tx.friend.update({ where: { id: row.id }, data: { acceptedAt: now, code: null } });
  return { name: other.name };
}

async function stop(tx: Tx, me: string, id: string): Promise<FriendsReply> {
  const row = await tx.friend.findUnique({ where: { id }, include: BOTH });
  // Only a parent of one of the two, and only while that kid is under 18.
  if (!row || !isOn(row) || ![...row.first.parents, ...row.second.parents].some(({ parentId }) => parentId === me)) return no("gone");
  await tx.friend.update({ where: { id }, data: { stoppedBy: me } });
  return {};
}

export function changeFriends(me: string, ask: FriendsRequest): Promise<FriendsReply> {
  return db.$transaction(async (tx): Promise<FriendsReply> => {
    switch (ask.do) {
      case "make": return make(tx, me);
      case "open": return open(tx, me, ask.key);
      case "finish": return finish(tx, me, ask.code);
      case "stop": return stop(tx, me, ask.id);
      case "cancel":
        await hold(tx, me);
        await tx.friendLink.deleteMany({ where: { userId: me } });
        await tx.friend.deleteMany({ where: { makerId: me, acceptedAt: null } });
        return {};
      // They need a new link after this, so both of them choose it again.
      case "allow":
        await tx.friend.deleteMany({ where: { id: ask.id, stoppedBy: me } });
        return {};
      // What a parent stopped stays, or ending it would undo that.
      case "end":
        await tx.friend.deleteMany({ where: { id: ask.id, stoppedBy: null, OR: [{ a: me }, { b: me }] } });
        return {};
    }
  });
}
