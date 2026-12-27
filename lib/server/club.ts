import { Prisma } from "../../generated/prisma/client";
import { type ClubCard, type ClubPage, clubPlace, type ClubRequest, type ClubShow, type Member, newKey, type OpenClub, type PastRound, type Round } from "../club";
import { GRADES } from "../rankings";
import { nameOf, SHOWS } from "../shows";
import { db } from "./db";

const MOST_CLUBS = 10;
/** How many shows one person can put up at a time. */
const MOST_WISHES = 10;
const MOST_ROUNDS = 1000;

/** Whoever has been in it the longest runs the club. Two who joined at the same moment go by their id, so everyone agrees on who it is. */
const FIRST_IN = [{ joinedAt: "asc" as const }, { userId: "asc" as const }];
const LATEST = [{ meetsAt: "desc" as const }, { id: "asc" as const }];

interface RoundRow { id: string; anime: number; title: string; cover: string; color: string | null; episodes: number | null; meetsAt: Date }

const toShow = ({ anime, title, cover, color, episodes }: Omit<RoundRow, "id" | "meetsAt">): ClubShow => ({ id: anime, title, cover, color, episodes });
const toRound = (round: RoundRow): Round => ({ id: round.id, show: toShow(round), meetsAt: round.meetsAt.toISOString() });
const toColumns = ({ id, ...show }: ClubShow) => ({ anime: id, title: show.title, cover: show.cover, color: show.color, episodes: show.episodes });

/** The clubs someone is in, the next meeting first and the ones that need a new show last. */
export async function clubsOf(userId: string): Promise<ClubCard[]> {
  const clubs = await db.club.findMany({
    where: { members: { some: { userId } } },
    select: { id: true, name: true, rounds: { orderBy: LATEST, take: 1 } },
  });
  const now = new Date().toISOString();
  return clubs
    .flatMap(({ id, name, rounds: [round] }) => (round ? [{ id, name, show: toShow(round), meetsAt: round.meetsAt.toISOString() }] : []))
    .sort((a, b) => Number(a.meetsAt < now) - Number(b.meetsAt < now) || a.meetsAt.localeCompare(b.meetsAt));
}

const OPEN_FOR = "30 days";

/** The clubs anyone can join, the next meeting first. Full ones aren't here, and neither are the ones that stopped picking shows. */
export async function openClubs(viewerId: string | undefined, most: number): Promise<OpenClub[]> {
  const me = viewerId ?? "";
  const rows = await db.$queryRaw<(Omit<RoundRow, "id"> & { id: string; name: string; count: number; most: number })[]>`
    SELECT c.id, c.name, c.most, r.anime, r.title, r.cover, r.color, r.episodes, r."meetsAt", m.count
    FROM club c
      CROSS JOIN LATERAL (SELECT * FROM club_round WHERE "clubId" = c.id ORDER BY "meetsAt" DESC, id LIMIT 1) r
      CROSS JOIN LATERAL (SELECT count(*)::int AS count, coalesce(bool_or("userId" = ${me}), false) AS "isMine" FROM club_member WHERE "clubId" = c.id) m
    WHERE c."isPublic" AND NOT m."isMine" AND m.count BETWEEN 1 AND c.most - 1
      AND r."meetsAt" > (now() AT TIME ZONE 'utc') - ${OPEN_FOR}::interval
      AND NOT EXISTS (SELECT 1 FROM club_ban b WHERE b."clubId" = c.id AND b."userId" = ${me})
    ORDER BY r."meetsAt" < (now() AT TIME ZONE 'utc'), r."meetsAt", c.id LIMIT ${most}`;
  return rows.map(({ id, name, count, most, meetsAt, ...show }) => ({ id, name, count, most, show: toShow(show), meetsAt: meetsAt.toISOString() }));
}

interface MemberRow { id: string; name: string; handle: string | null; isPrivate: boolean; zone: string | null; isFour: boolean; grade: string | null; take: string | null }

/** What a show can be called on a board. The owner of the list in data/ has some under a name instead of a number. */
const namesOf = (anime: number) => [nameOf(anime), ...SHOWS.filter(({ id }) => id === anime).map(({ name }) => name)];

function placeOf(isFour: boolean, grade: string | null): number | null {
  const at = (GRADES as readonly string[]).indexOf(grade ?? "");
  return isFour ? 0 : at < 0 ? null : at + 1;
}

/** Everyone in a club with what they made of a show. The database picks that out of each collection, because a whole one can be megabytes. Which episode someone is on is nobody else's business, so that stays there. */
function membersOf(clubId: string, round: RoundRow) {
  const names = namesOf(round.anime);
  return db.$queryRaw<MemberRow[]>`
    SELECT u.id, u.name, u.handle, u."isPrivate", m.zone, t.text AS take,
      EXISTS (SELECT 1 FROM json_array_elements_text(c.board->'four') one WHERE one = ANY(${names})) AS "isFour",
      (SELECT value FROM json_each_text(c.board->'grades') WHERE key = ANY(${names}) LIMIT 1) AS grade
    FROM club_member m JOIN "user" u ON u.id = m."userId"
      LEFT JOIN collection c ON c."userId" = u.id
      LEFT JOIN club_take t ON t."userId" = u.id AND t."roundId" = ${round.id}
    WHERE m."clubId" = ${clubId}
    ORDER BY m."joinedAt", m."userId"`;
}

/** A club the way one of its members sees it. Null for anyone else, the same as when there's no such club. */
export async function clubFor(id: string, viewerId: string, roundId: string | null): Promise<ClubPage | null> {
  const club = await db.club.findFirst({
    where: { id, members: { some: { userId: viewerId } } },
    include: { rounds: { orderBy: LATEST, take: MOST_ROUNDS }, wishes: { orderBy: { at: "asc" } } },
  });
  const latest = club?.rounds[0];
  const round = roundId ? club?.rounds.find((one) => one.id === roundId) : latest;
  if (!club || !latest || !round) return null;

  const isOpen = round.meetsAt.getTime() <= Date.now();
  const rows = await membersOf(id, round);
  const hasGraded = rows.some((row) => row.id === viewerId && placeOf(row.isFour, row.grade) !== null);
  const members = rows.map((row, i): Member => {
    const isMe = row.id === viewerId;
    const place = placeOf(row.isFour, row.grade);
    return {
      name: row.name,
      handle: row.handle ?? "",
      isPrivate: row.isPrivate,
      isMe,
      isHost: i === 0,
      hasTake: row.take !== null,
      // Before the meeting, not even the page's data has what the others wrote.
      take: isOpen || isMe ? row.take : null,
      zone: row.zone,
      hasGrade: place !== null,
      // The same goes for grades, until they've given their own.
      place: hasGraded ? place : null,
    };
  });

  const wanted = Map.groupBy(club.wishes, ({ anime }) => anime);
  const wishes = [...wanted.values()]
    .flatMap((all) => (all[0] ? [{ ...toShow(all[0]), count: all.length, isMine: all.some(({ userId }) => userId === viewerId) }] : []))
    .sort((a, b) => b.count - a.count); // The same number of votes keeps the one that was put up first in front.
  return {
    id,
    name: club.name,
    invite: club.invite,
    isPublic: club.isPublic,
    days: club.days,
    most: club.most,
    video: isOpen || members[0]?.isMe || !club.video ? club.video : null,
    isHost: members[0]?.isMe ?? false,
    round: toRound(round),
    isLatest: round === latest,
    isOpen,
    hasGraded,
    members,
    wishes,
    others: club.rounds.filter((one) => one !== round).map(toRound),
  };
}

/** Every show a club is done with, newest first, with the club's grade for the ones its member has graded too. Null for anyone else. */
export async function historyFor(id: string, viewerId: string): Promise<{ name: string; rounds: PastRound[] } | null> {
  const club = await db.club.findFirst({ where: { id, members: { some: { userId: viewerId } } }, select: { name: true, rounds: { orderBy: LATEST, take: MOST_ROUNDS } } });
  if (!club) return null;
  const past = club.rounds.slice(1);
  const names = [...new Set(past.flatMap(({ anime }) => namesOf(anime)))];
  const rows = await db.$queryRaw<{ userId: string; name: string; grade: string | null }[]>`
    SELECT c."userId", g.key AS name, g.value AS grade
    FROM club_member m JOIN collection c ON c."userId" = m."userId" CROSS JOIN LATERAL json_each_text(c.board->'grades') g
    WHERE m."clubId" = ${id} AND g.key = ANY(${names})
    UNION ALL
    SELECT c."userId", f.value, NULL
    FROM club_member m JOIN collection c ON c."userId" = m."userId" CROSS JOIN LATERAL json_array_elements_text(c.board->'four') f
    WHERE m."clubId" = ${id} AND f.value = ANY(${names})`;
  const byName = Map.groupBy(rows, ({ name }) => name);
  const rounds = past.map((round): PastRound => {
    const places = new Map<string, number>();
    for (const { userId, grade } of namesOf(round.anime).flatMap((name) => byName.get(name) ?? [])) {
      const place = placeOf(grade === null, grade);
      // A show on Mt. Rushmore can have a grade as well. The mountain is the higher one.
      if (place !== null) places.set(userId, Math.min(place, places.get(userId) ?? place));
    }
    const mine = places.get(viewerId) ?? null;
    return { ...toRound(round), graded: places.size, mine, all: mine === null ? null : clubPlace([...places.values()]) };
  });
  return { name: club.name, rounds };
}

export interface Invite { id: string; name: string; host: string; count: number; most: number; show: ClubShow; meetsAt: string; days: number; isPublic: boolean; isMember: boolean }

/** What a club says before someone joins, by its invite, or by itself when it's open. The video link and who else is in it are only for members. */
export async function inviteFor(where: { invite: string } | { id: string; isPublic: true }, viewerId: string | undefined): Promise<Invite | null> {
  const club = await db.club.findUnique({
    where,
    include: { rounds: { orderBy: LATEST, take: 1 }, members: { orderBy: FIRST_IN, select: { userId: true, user: { select: { name: true } } } } },
  });
  const [round] = club?.rounds ?? [];
  const [host] = club?.members ?? [];
  if (!club || !round || !host) return null;
  return { id: club.id, name: club.name, host: host.user.name, count: club.members.length, most: club.most, show: toShow(round), meetsAt: round.meetsAt.toISOString(), days: club.days, isPublic: club.isPublic, isMember: club.members.some(({ userId }) => userId === viewerId) };
}

/** Why something didn't happen, for the page to say. */
export type Refusal = "gone" | "full" | "too-many" | "no-name" | "not-host" | "has-takes" | "already-met" | "out";
type Answer = { club: string | null } | { refused: Refusal };
const no = (refused: Refusal): Answer => ({ refused });

type Tx = Prisma.TransactionClient;

/** One change to a club at a time, so two at once can't get past a limit or both become the first. False when it's gone. */
async function hold(tx: Tx, clubId: string): Promise<boolean> {
  return (await tx.$queryRaw<unknown[]>`SELECT id FROM club WHERE id = ${clubId} FOR UPDATE`).length > 0;
}

async function start(tx: Tx, userId: string, { name, show, meetsAt, days, isPublic, most, video, zone }: Extract<ClubRequest, { do: "start" }>): Promise<Answer> {
  if ((await tx.clubMember.count({ where: { userId } })) >= MOST_CLUBS) return no("too-many");
  const { id } = await tx.club.create({
    data: {
      id: newKey(),
      name,
      invite: newKey(),
      days,
      isPublic,
      most,
      video,
      members: { create: { userId, zone } },
      rounds: { create: { id: newKey(), ...toColumns(show), meetsAt } },
    },
  });
  return { club: id };
}

async function join(tx: Tx, userId: string, where: { invite: string } | { id: string; isPublic: true }, zone: string | null): Promise<Answer> {
  const club = await tx.club.findUnique({ where, select: { id: true } });
  if (!club || !(await hold(tx, club.id))) return no("gone");
  // It may have changed while this was waiting for its turn.
  const now = await tx.club.findUnique({ where, select: { most: true, members: { select: { userId: true } } } });
  if (!now) return no("gone");
  if (now.members.some((one) => one.userId === userId)) return { club: club.id };
  if (now.members.length === 0) return no("gone");
  if (now.members.length >= now.most) return no("full");
  if ((await tx.clubMember.count({ where: { userId } })) >= MOST_CLUBS) return no("too-many");
  const ban = { clubId: club.id, userId };
  // A new invite after being taken out means they're welcome again.
  if ("invite" in where) await tx.clubBan.deleteMany({ where: ban });
  else if ((await tx.clubBan.count({ where: ban })) > 0) return no("out");
  await tx.clubMember.create({ data: { ...ban, zone } });
  return { club: club.id };
}

/** Does what someone asked, if it's theirs to do. */
export const changeClub = (userId: string, ask: ClubRequest): Promise<Answer> =>
  db.$transaction(async (tx): Promise<Answer> => {
    if (ask.do === "start" || ask.do === "join" || ask.do === "enter") {
      // The others need something to call them.
      const user = await tx.user.findUnique({ where: { id: userId }, select: { handle: true } });
      if (!user?.handle) return no("no-name");
      if (ask.do === "start") return start(tx, userId, ask);
      return join(tx, userId, ask.do === "join" ? { invite: ask.invite } : { id: ask.club, isPublic: true }, ask.zone);
    }

    const { club: clubId } = ask;
    if (!(await hold(tx, clubId))) return no("gone");
    const members = await tx.clubMember.findMany({ where: { clubId }, orderBy: FIRST_IN, select: { userId: true, user: { select: { handle: true } } } });
    if (!members.some((one) => one.userId === userId)) return no("gone");
    const isHost = members[0]?.userId === userId;
    const latest = await tx.clubRound.findFirst({ where: { clubId }, orderBy: LATEST });
    if (!latest) return no("gone");
    const hasMet = latest.meetsAt.getTime() <= Date.now();
    const done = { club: clubId };

    switch (ask.do) {
      case "leave":
        await tx.clubMember.delete({ where: { clubId_userId: { clubId, userId } } });
        // Nobody could ever open it again.
        if (members.length === 1) await tx.club.delete({ where: { id: clubId } });
        return { club: null };
      case "remove": {
        if (!isHost) return no("not-host");
        const gone = members.find((one) => one.user.handle === ask.handle);
        if (!gone || gone.userId === userId) return done;
        await tx.clubMember.delete({ where: { clubId_userId: { clubId, userId: gone.userId } } });
        await tx.clubBan.createMany({ data: { clubId, userId: gone.userId }, skipDuplicates: true });
        await tx.club.update({ where: { id: clubId }, data: { invite: newKey() } });
        return done;
      }
      case "plan":
        if (!isHost) return no("not-host");
        // Moving a meeting that has started would close everyone's takes again.
        if (ask.meetsAt && hasMet) return no("already-met");
        await tx.club.update({ where: { id: clubId }, data: { isPublic: ask.isPublic, most: ask.most, video: ask.video } });
        if (ask.meetsAt) await tx.clubRound.update({ where: { id: latest.id }, data: { meetsAt: ask.meetsAt } });
        return done;
      case "wish":
        if ((await tx.clubWish.count({ where: { clubId, userId, anime: { not: ask.show.id } } })) >= MOST_WISHES) return no("too-many");
        await tx.clubWish.createMany({ data: { clubId, userId, ...toColumns(ask.show) }, skipDuplicates: true });
        return done;
      case "unwish":
        await tx.clubWish.deleteMany({ where: { clubId, userId, anime: ask.anime } });
        return done;
      case "pick":
        if (!isHost) return no("not-host");
        if (hasMet) {
          await tx.clubRound.create({ data: { id: newKey(), clubId, ...toColumns(ask.show), meetsAt: ask.meetsAt } });
        } else {
          // Before the meeting it's a change of plans, which can't throw away what someone wrote.
          if ((await tx.clubTake.count({ where: { roundId: latest.id } })) > 0) return no("has-takes");
          await tx.clubRound.update({ where: { id: latest.id }, data: { ...toColumns(ask.show), meetsAt: ask.meetsAt } });
        }
        await tx.club.update({ where: { id: clubId }, data: { days: ask.days } });
        await tx.clubWish.deleteMany({ where: { clubId, anime: ask.show.id } });
        return done;
      case "take": {
        const round = await tx.clubRound.findFirst({ where: { id: ask.round, clubId }, select: { id: true } });
        if (!round) return no("gone");
        const key = { roundId: round.id, userId };
        if (ask.text === "") await tx.clubTake.deleteMany({ where: key });
        else await tx.clubTake.upsert({ where: { roundId_userId: key }, create: { ...key, text: ask.text }, update: { text: ask.text } });
        return done;
      }
    }
  });
