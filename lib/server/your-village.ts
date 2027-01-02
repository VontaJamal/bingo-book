import { LAST_LIKED } from "../alike";
import type { Group, Neighbor, SaveGroup, Villager } from "../your-village";
import { MOST_GROUPS } from "../your-village";
import { connectedTo, villagersOf } from "./connections";
import { db } from "./db";
import { rankedBy } from "./taste";

/** How many shows someone and each of these people both like. Someone who isn't in the Village has no taste to go by, so they aren't in it. */
async function likesWith(me: string, ids: string[]): Promise<Map<string, number>> {
  const mine = (await rankedBy(me)).filter(({ place }) => place <= LAST_LIKED);
  if (mine.length === 0 || ids.length === 0) return new Map();
  // A franchise on one side can be a few shows on the other, and that's still one.
  const rows = await db.$queryRaw<{ userId: string; likes: number }[]>`
    SELECT t."userId", least(count(DISTINCT t.show), count(DISTINCT mine.show))::int AS likes
    FROM taste t JOIN unnest(${mine.map(({ anime }) => anime)}::int[], ${mine.map(({ show }) => show)}::text[]) AS mine(anime, show) ON mine.anime = t.anime
    WHERE t."userId" = ANY(${ids}) AND t.place <= ${LAST_LIKED}
    GROUP BY t."userId"`;
  return new Map(rows.map(({ userId, likes }) => [userId, likes]));
}

/** Everything on someone's own page about their village. */
export async function yourVillage(me: string): Promise<{ asks: Villager[]; asked: Villager[]; people: Neighbor[]; groups: Group[]; front: string[] }> {
  const [{ asks, asked, connected }, ids, groups, front] = await Promise.all([
    villagersOf(me),
    connectedTo(me),
    db.villageGroup.findMany({ where: { userId: me }, include: { members: { select: { userId: true } } }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] }),
    db.villageFront.findMany({ where: { userId: me }, orderBy: { place: "asc" } }),
  ]);
  const likes = await likesWith(me, [...ids.values()]);
  const handles = new Map([...ids].map(([handle, id]) => [id, handle]));
  return {
    asks, asked,
    people: connected.map((one) => ({ ...one, likes: likes.get(ids.get(one.handle) ?? "") ?? 0 })),
    // Someone who's private for now isn't shown, and is back in the group after that.
    groups: groups.map(({ id, name, members }) => ({ id, name, handles: members.flatMap(({ userId }) => handles.get(userId) ?? []) })),
    front: front.flatMap(({ memberId }) => handles.get(memberId) ?? []),
  };
}

/** Makes a group or changes one, with only people they're connected with. Null when it isn't theirs, "full" when they have too many. */
export async function saveGroup(me: string, { id, name, handles }: SaveGroup): Promise<string | "full" | null> {
  const people = await connectedTo(me);
  const picked = handles.flatMap((handle) => people.get(handle) ?? []);
  return db.$transaction(async (tx) => {
    if (id === undefined) {
      // One at a time for each person, so two tabs can't go over the limit together.
      await tx.$queryRaw`SELECT 1 FROM "user" WHERE id = ${me} FOR UPDATE`;
      if ((await tx.villageGroup.count({ where: { userId: me } })) >= MOST_GROUPS) return "full";
      const made = await tx.villageGroup.create({ data: { userId: me, name, members: { create: picked.map((userId) => ({ userId })) } } });
      return made.id;
    }
    const { count } = await tx.villageGroup.updateMany({ where: { id, userId: me }, data: { name } });
    if (count === 0) return null;
    // Only the ones on the page were there to be taken out.
    const shown = [...people.values()];
    await tx.villageGroupMember.deleteMany({ where: { groupId: id, userId: { in: shown, notIn: picked } } });
    await tx.villageGroupMember.createMany({ data: picked.map((userId) => ({ groupId: id, userId })), skipDuplicates: true });
    return id;
  });
}

/** The people in it stay in the village. */
export async function deleteGroup(me: string, id: string): Promise<void> {
  await db.villageGroup.deleteMany({ where: { id, userId: me } });
}

/** Who's on their own page from now on, in this order, until they change it. Only people they're connected with. */
export async function saveFront(me: string, handles: string[]): Promise<void> {
  const people = await connectedTo(me);
  const picked = handles.flatMap((handle) => people.get(handle) ?? []);
  await db.$transaction(async (tx) => {
    // One at a time for each person, so two tabs can't leave a mix.
    await tx.$queryRaw`SELECT 1 FROM "user" WHERE id = ${me} FOR UPDATE`;
    await tx.villageFront.deleteMany({ where: { userId: me } });
    await tx.villageFront.createMany({ data: picked.map((memberId, place) => ({ userId: me, memberId, place })) });
  });
}
