import type { Villagers } from "../../app/connect/villagers";
import { grownUp, isTeen } from "../age";
import { type Offer, pairOf, type Tie, tieOf } from "../connection";
import { db } from "./db";
import { fourFor } from "./village";

/** There's a row when they're blocked, or when their account waits for the owner of the site to approve it. */
const HELD = { blocked: { select: { id: true } } } as const;

/** What someone's profile offers to whoever is looking at it. */
export async function offerFor(otherId: string, viewerId: string | undefined): Promise<Offer> {
  if (!viewerId) return "out";
  const [viewer, other, row] = await Promise.all([
    db.user.findUnique({ where: { id: viewerId }, select: { handle: true, isPrivate: true, born: true, ...HELD } }),
    db.blocked.findUnique({ where: { userId: otherId }, select: { id: true } }),
    db.connection.findUnique({ where: { a_b: pairOf(viewerId, otherId) } }),
  ]);
  if (viewer?.blocked) return "held";
  if (viewer && isTeen(viewer.born)) return "teen";
  // Only the owner of the site still sees them.
  if (other) return "closed";
  const tie = tieOf(row, viewerId);
  if (tie !== "none") return tie;
  if (!viewer?.handle) return "nameless";
  return viewer.isPrivate ? "hidden" : tie;
}

/** Asks someone, or says yes when they asked first. Null when there's nobody to ask, or when they said no before, "not yet" when the one asking can't be seen. */
export async function connect(me: string, handle: string): Promise<Tie | "not yet" | null> {
  const [mine, other] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: me }, select: { handle: true, isPrivate: true, born: true, ...HELD } }),
    db.user.findUnique({ where: { handle }, select: { id: true, isPrivate: true, born: true, ...HELD } }),
  ]);
  if (!other || other.isPrivate || other.blocked || isTeen(other.born) || other.id === me) return null;
  if (!mine.handle || mine.isPrivate || mine.blocked || isTeen(mine.born)) return "not yet";
  const { a, b } = pairOf(me, other.id);
  // The database decides, so two people who ask each other at once are connected.
  await db.$executeRaw`
    INSERT INTO connection (a, b, "askedBy") VALUES (${a}, ${b}, ${me})
    ON CONFLICT (a, b) DO UPDATE SET
      "askedBy" = CASE WHEN connection."refusedBy" = ${me} THEN ${me} ELSE connection."askedBy" END,
      "askedAt" = CASE WHEN connection."refusedBy" = ${me} THEN now() ELSE connection."askedAt" END,
      "acceptedAt" = CASE WHEN connection."refusedBy" = ${me} THEN NULL ELSE now() END,
      "refusedBy" = NULL
    WHERE connection."refusedBy" = ${me}
      OR (connection."refusedBy" IS NULL AND connection."askedBy" <> ${me} AND connection."acceptedAt" IS NULL)`;
  const tie = tieOf(await db.connection.findUnique({ where: { a_b: { a, b } } }), me);
  return tie === "closed" ? null : tie;
}

/** Takes back a question, says no, or ends a connection. After those two, the other one can't ask again. They aren't told. */
export async function disconnect(me: string, handle: string): Promise<"none" | null> {
  const other = await db.user.findUnique({ where: { handle }, select: { id: true } });
  if (!other) return null;
  const pair = pairOf(me, other.id);
  const { count } = await db.connection.deleteMany({ where: { ...pair, askedBy: me, acceptedAt: null, refusedBy: null } });
  if (count === 0) await db.connection.updateMany({ where: { ...pair, refusedBy: null }, data: { acceptedAt: null, refusedBy: me } });
  // Neither of them keeps the other one in a group or on their page.
  await db.villageFront.deleteMany({ where: { OR: [{ userId: me, memberId: other.id }, { userId: other.id, memberId: me }] } });
  await db.villageGroupMember.deleteMany({ where: { OR: [{ userId: other.id, group: { userId: me } }, { userId: me, group: { userId: other.id } }] } });
  return "none";
}

/** Someone who's private, blocked, not approved yet or too young isn't in anyone's list until that's over. */
const seen = () => {
  const { full, day, month } = grownUp();
  return { isPrivate: false, handle: { not: null }, blocked: null, OR: [{ born: null }, { born: { lt: month } }, { born: { gte: full, lte: day } }] };
};

/** How many people wait for an answer. */
export const countAsks = (me: string): Promise<number> =>
  db.connection.count({ where: { acceptedAt: null, refusedBy: null, askedBy: { not: me }, OR: [{ a: me, second: seen() }, { b: me, first: seen() }] } });

const mineAnd = (me: string) => [{ a: me, second: seen() }, { b: me, first: seen() }];

/** Everyone someone is connected with, the newest first, and who's waiting for an answer. Only for themselves. With `most`, only the first few of each, and the people they picked instead of the newest. */
export async function villagersOf(me: string, most = Infinity): Promise<Villagers> {
  const [front, rows] = await Promise.all([most === Infinity ? [] : db.villageFront.findMany({ where: { userId: me }, orderBy: { place: "asc" } }), db.connection.findMany({
    where: { refusedBy: null, OR: mineAnd(me) },
    include: { first: { select: { id: true, handle: true } }, second: { select: { id: true, handle: true } } },
    orderBy: [{ acceptedAt: "desc" }, { askedAt: "desc" }],
  })]);
  const all: Record<"asks" | "connected" | "asked", { id: string; handle: string }[]> = { asks: [], connected: [], asked: [] };
  for (const row of rows) {
    const { id, handle } = row.a === me ? row.second : row.first;
    const tie = tieOf(row, me);
    if (handle && tie !== "none" && tie !== "closed") all[tie].push({ id, handle });
  }
  const byId = new Map(all.connected.map((one) => [one.id, one]));
  // Someone who's private for now isn't there. When nobody they picked is, it's the newest.
  const picked = front.flatMap(({ memberId }) => byId.get(memberId) ?? []);
  const few = { asks: all.asks.slice(0, most), connected: picked.length > 0 ? picked : all.connected.slice(0, most), asked: all.asked.slice(0, most) };
  const people = await fourFor(Object.values(few).flat().map(({ id }) => id));
  const found = (some: { handle: string }[]) => some.flatMap(({ handle }) => people.get(handle) ?? []);
  return {
    asks: found(few.asks), connected: found(few.connected), asked: found(few.asked),
    counts: { asks: all.asks.length, connected: all.connected.length, asked: all.asked.length },
  };
}

/** The ids of everyone someone is connected with and can see now, by handle. */
export async function connectedTo(me: string): Promise<Map<string, string>> {
  const rows = await db.connection.findMany({
    where: { acceptedAt: { not: null }, refusedBy: null, OR: mineAnd(me) },
    select: { a: true, first: { select: { id: true, handle: true } }, second: { select: { id: true, handle: true } } },
  });
  return new Map(rows.flatMap((row) => { const { id, handle } = row.a === me ? row.second : row.first; return handle ? [[handle, id] as const] : []; }));
}
