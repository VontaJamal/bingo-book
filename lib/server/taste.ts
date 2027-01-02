import { type Ranked, rankedOf } from "../alike";
import { EMPTY } from "../board";
import { fromRow, NOTHING } from "../saved-data";
import { collect, SHOWS, START } from "../shows";
import { clean } from "../titles";
import { isOwner } from "./auth";
import { db } from "./db";
import { forOthers, titleOf } from "./titles";

const isSameRow = (a: Ranked, b: Ranked) =>
  a.show === b.show && a.label === b.label && a.cover === b.cover && a.isMain === b.isMain && a.place === b.place;

/** What someone has ranked, also when they aren't in the Village. */
export async function rankedBy(userId: string): Promise<Ranked[]> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true, emailVerified: true, collection: true } });
  if (!user) return [];
  const saved = user.collection ? fromRow(user.collection) : NOTHING;
  const { shows, board } = isOwner(user) ? collect(SHOWS, START, saved) : collect([], EMPTY, saved);
  return rankedOf(shows, board);
}

/** Brings what others are matched with up to date. Someone who isn't in the Village keeps nothing there. */
export async function syncTaste(userId: string): Promise<void> {
  // Asking for titles can take a while, so that goes before the transaction. In there they're known.
  const kept = await db.collection.findUnique({ where: { userId } });
  if (kept) await forOthers([fromRow(kept)]);
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { email: true, emailVerified: true, isListed: true, isPrivate: true } });
    if (!user) return;
    if (!user.isListed || user.isPrivate) {
      await tx.taste.deleteMany({ where: { userId } });
      return;
    }
    const row = await tx.collection.findUnique({ where: { userId } });
    const saved = row ? clean(fromRow(row), titleOf) : NOTHING;
    const { shows, board } = isOwner(user) ? collect(SHOWS, START, saved) : collect([], EMPTY, saved);
    const next = new Map(rankedOf(shows, board).map((one) => [one.anime, one]));
    const before = new Map((await tx.taste.findMany({ where: { userId } })).map((one) => [one.anime, one]));

    // Most saves change one show, so only what's different is written.
    const gone = [...before.values()].filter((one) => { const now = next.get(one.anime); return !now || !isSameRow(one, now); });
    const fresh = [...next.values()].filter((one) => { const then = before.get(one.anime); return !then || !isSameRow(one, then); });
    if (gone.length > 0) await tx.taste.deleteMany({ where: { userId, anime: { in: gone.map(({ anime }) => anime) } } });
    if (fresh.length > 0) await tx.taste.createMany({ data: fresh.map((one) => ({ userId, ...one })), skipDuplicates: true });
  });
}
