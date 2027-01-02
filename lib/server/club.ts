import { Prisma } from "../../generated/prisma/client";
import { type ClubCard, type ClubPage, clubPlace, type ClubRequest, type ClubShow, type ClubStatus, INVITE_DAYS, type Member, MOST_MEMBERS, newKey, type PastCard, type PastClub, type PastRound, type PastShow, type PublicClub, type Round } from "../club";
import { isGrown, isTeen } from "../age";
import { GRADES } from "../rankings";
import { nameOf, SHOWS } from "../shows";
import { mangaName } from "../shelf";
import { wordsOf } from "../search";
import { type Problem, problemIn } from "../words";
import { canBeWhole, chaptersIn, findShow, type Found, type Named, seasonIds, withChapters, withPart } from "./club-shows";
import { db } from "./db";
import { friendIdsOf } from "./friends";
import { report } from "./reports";
import { fourFor } from "./village";

const MOST_CLUBS = 10;
/** How many shows one person can put up at a time. */
const MOST_WISHES = 10;
const MOST_ROUNDS = 1000;
/** How many people can wait for a yes from one club. */
const MOST_ASKS = 50;
const DAY_MS = 86_400_000;

/** Someone who's blocked, or whose account waits for the owner of the site, is in no club until that's over: they don't see it, and it doesn't see them. */
const SEEN = { user: { blocked: null } } as const;
/** Someone who's in it now. The ones who left are kept for their own past clubs. */
const IN = { leftAt: null, ...SEEN } as const;
/** A club people can find. */
const PUBLIC = { isPublic: true, endedAt: null } as const;
/** The clubs someone is in, without the ones that ended. */
const withMe = (userId: string) => ({ endedAt: null, members: { some: { userId, ...IN } } });

/** Whoever has been in it the longest runs the club. Two who joined at the same moment go by their id, so everyone agrees on who it is. */
const FIRST_IN = [{ joinedAt: "asc" as const }, { userId: "asc" as const }];
const LATEST = [{ startedAt: "desc" as const }, { id: "asc" as const }];

interface RoundRow { id: string; anime: number; title: string; cover: string; color: string | null; episodes: number | null; isWhole: boolean; upTo: number | null; startedAt: Date; endsAt: Date }

function toShow({ anime, title, cover, color, episodes, isWhole, upTo }: Omit<RoundRow, "id" | "startedAt" | "endsAt">, isManga: boolean): ClubShow {
  const found = { id: anime, title, cover, color, episodes };
  return isManga ? withChapters(found, upTo) : withPart(found, isWhole);
}
const toRound = (round: RoundRow, isManga: boolean): Round => ({ id: round.id, show: toShow(round, isManga), startedAt: round.startedAt.toISOString(), endsAt: round.endsAt.toISOString() });
/** Which seasons or chapters of it, from what someone sent. */
const toPart = (show: Found, isManga: boolean, { isWhole, upTo }: { isWhole: boolean; upTo: number | null }) => ({ isWhole: !isManga && isWhole && canBeWhole(show.id), upTo: isManga ? chaptersIn(show, upTo) : null });
const toColumns = ({ id, title, cover, color, episodes }: Found) => ({ anime: id, title, cover, color, episodes });
const toNamed = (show: Named) => ({ ...toColumns(show), names: show.names });

/** The clubs someone is in, the next one to finish first and the ones whose time is up last. */
export async function clubsOf(userId: string): Promise<ClubCard[]> {
  const clubs = await db.club.findMany({
    where: withMe(userId),
    select: {
      id: true, name: true, isManga: true,
      rounds: { orderBy: LATEST, take: 1 },
      members: { where: IN, orderBy: FIRST_IN, take: 1, select: { userId: true } },
      _count: { select: { asks: { where: { isRefused: false, ...SEEN } } } },
    },
  });
  const now = new Date().toISOString();
  return clubs
    .flatMap(({ id, name, isManga, rounds: [round], members: [host], _count: { asks } }) =>
      round ? [{ id, name, show: toShow(round, isManga), endsAt: round.endsAt.toISOString(), isHost: host?.userId === userId, asks: host?.userId === userId ? asks : 0 }] : [])
    .sort((a, b) => Number(a.endsAt < now) - Number(b.endsAt < now) || a.endsAt.localeCompare(b.endsAt));
}

interface MemberRow { id: string; name: string; handle: string | null; isFour: boolean; grade: string | null; take: string | null; isTakenDown: boolean }

/** What a show can be called on a board. The owner of the list in data/ has some under a name instead of a number. */
const namesOf = (anime: number, isManga: boolean) => isManga ? [mangaName(anime)] : [nameOf(anime), ...SHOWS.filter(({ id }) => id === anime).map(({ name }) => name)];

/** Manga has a board of its own, inside the one for anime. */
const boardIn = (isManga: boolean) => isManga ? Prisma.sql`c.board->'manga'` : Prisma.sql`c.board`;

function placeOf(isFour: boolean, grade: string | null): number | null {
  const at = (GRADES as readonly string[]).indexOf(grade ?? "");
  return isFour ? 0 : at < 0 ? null : at + 1;
}

/** Everyone in a club with what they made of a show. The database picks that out of each collection, because a whole one can be megabytes. Which episode someone is on is nobody else's business, so that stays there. */
function membersOf(clubId: string, round: RoundRow, isManga: boolean) {
  const names = namesOf(round.anime, isManga);
  const board = boardIn(isManga);
  return db.$queryRaw<MemberRow[]>`
    SELECT u.id, u.name, u.handle, t.text AS take, coalesce(t."isTakenDown", false) AS "isTakenDown",
      EXISTS (SELECT 1 FROM json_array_elements_text(${board}->'four') one WHERE one = ANY(${names})) AS "isFour",
      (SELECT value FROM json_each_text(${board}->'grades') WHERE key = ANY(${names}) LIMIT 1) AS grade
    FROM club_member m JOIN "user" u ON u.id = m."userId"
      LEFT JOIN collection c ON c."userId" = u.id
      LEFT JOIN club_take t ON t."userId" = u.id AND t."roundId" = ${round.id}
    WHERE m."clubId" = ${clubId} AND m."leftAt" IS NULL AND NOT EXISTS (SELECT 1 FROM blocked b WHERE b."userId" = u.id)
    ORDER BY m."joinedAt", m."userId"`;
}

/** A club the way one of its members sees it. Null for anyone else, the same as when there's no such club. The one who runs it can check the takes before grading, or nobody could take a bad one down. */
export async function clubFor(id: string, viewerId: string, roundId: string | null, wantsCheck = false): Promise<ClubPage | null> {
  const club = await db.club.findFirst({
    where: { id, ...withMe(viewerId) },
    include: {
      rounds: { orderBy: LATEST, take: MOST_ROUNDS },
      wishes: { where: { member: IN }, orderBy: { at: "asc" } },
      asks: { where: { isRefused: false, ...SEEN }, orderBy: { at: "asc" }, select: { user: { select: { id: true, name: true, handle: true } } } },
    },
  });
  const latest = club?.rounds[0];
  const round = roundId ? club?.rounds.find((one) => one.id === roundId) : latest;
  if (!club || !latest || !round) return null;

  const rows = await membersOf(id, round, club.isManga);
  const isHost = rows[0]?.id === viewerId;
  // Who has an open profile is up to `fourFor`: nobody private, blocked or under 18.
  const [open, friends] = await Promise.all([fourFor([...rows.map((row) => row.id), ...(isHost ? club.asks.map(({ user }) => user.id) : [])]), friendIdsOf(viewerId)]);
  const fourOf = (handle: string | null) => open.get(handle ?? "")?.four ?? null;
  const hasGraded = rows.some((row) => row.id === viewerId && placeOf(row.isFour, row.grade) !== null);
  const isChecking = isHost && wantsCheck && !hasGraded;
  const members = rows.map((row, i): Member => {
    const isMe = row.id === viewerId;
    const place = placeOf(row.isFour, row.grade);
    const take = row.isTakenDown ? null : row.take;
    return {
      name: row.name,
      handle: row.handle ?? "",
      four: fourOf(row.handle),
      isFriend: friends.has(row.id),
      isMe,
      isHost: i === 0,
      hasTake: take !== null,
      // Before their own grade, not even the page's data has what the others wrote. Someone who took their grade back has their take put away with it.
      take: isMe || isChecking || (hasGraded && place !== null) ? take : null,
      isTakenDown: isMe && row.isTakenDown,
      hasGrade: place !== null,
      // The same goes for grades.
      place: hasGraded ? place : null,
    };
  });

  const wanted = Map.groupBy(club.wishes, ({ anime }) => anime);
  const wishes = [...wanted.values()]
    .flatMap((all) => (all[0] ? [{ ...toShow({ ...all[0], isWhole: false, upTo: null }, club.isManga), count: all.length, isMine: all.some(({ userId }) => userId === viewerId) }] : []))
    .sort((a, b) => b.count - a.count); // The same number of votes keeps the one that was put up first in front.
  return {
    id,
    name: club.name,
    isManga: club.isManga,
    invite: isHost && club.invite && club.inviteEndsAt && club.inviteEndsAt.getTime() > Date.now() ? { key: club.invite, endsAt: club.inviteEndsAt.toISOString() } : null,
    asks: isHost ? club.asks.map(({ user: { id, name, handle } }) => ({ name, handle: handle ?? "", four: fourOf(handle), isFriend: friends.has(id) })) : [],
    days: club.days,
    most: club.isPublic ? club.most : null,
    isGrown: club.most !== null,
    isPicking: club.isPicking,
    isHost,
    round: toRound(round, club.isManga),
    isLatest: round === latest,
    isOver: round.endsAt.getTime() <= Date.now(),
    isChecking,
    hasGraded,
    members,
    wishes,
    others: club.rounds.filter((one) => one !== round).map((one) => toRound(one, club.isManga)),
  };
}

/** The clubs someone is in with how many people are in each one and how many graded the show, for the page with all of them. */
export async function clubStatusOf(userId: string): Promise<ClubStatus[]> {
  const clubs = await clubsOf(userId);
  const latest = await db.clubRound.findMany({ where: { clubId: { in: clubs.map(({ id }) => id) } }, orderBy: LATEST });
  return Promise.all(clubs.map(async (club) => {
    const round = latest.find(({ clubId }) => clubId === club.id);
    const rows = round ? await membersOf(club.id, round, club.show.isManga) : [];
    return { ...club, members: rows.length, graded: rows.filter(({ isFour, grade }) => placeOf(isFour, grade) !== null).length };
  }));
}

/** How many people wait for a yes from someone, in all the clubs they run. */
export const countClubAsks = async (userId: string): Promise<number> => (await clubsOf(userId)).reduce((sum, { asks }) => sum + asks, 0);

/** What everyone in a club made of some shows, by show and then by person. `viewerId` is in it too after leaving. */
async function placesIn(clubId: string, viewerId: string, rounds: RoundRow[], isManga: boolean): Promise<Map<RoundRow, Map<string, number>>> {
  const names = [...new Set(rounds.flatMap(({ anime }) => namesOf(anime, isManga)))];
  const rows = await db.$queryRaw<{ userId: string; name: string; grade: string | null }[]>`
    WITH people AS (
      SELECT c."userId", ${boardIn(isManga)} AS board FROM club_member m JOIN collection c ON c."userId" = m."userId"
      WHERE m."clubId" = ${clubId} AND (m."leftAt" IS NULL OR m."userId" = ${viewerId}) AND NOT EXISTS (SELECT 1 FROM blocked b WHERE b."userId" = m."userId")
    )
    SELECT "userId", g.key AS name, g.value AS grade FROM people CROSS JOIN LATERAL json_each_text(board->'grades') g WHERE g.key = ANY(${names})
    UNION ALL
    SELECT "userId", f.value, NULL FROM people CROSS JOIN LATERAL json_array_elements_text(board->'four') f WHERE f.value = ANY(${names})`;
  const byName = Map.groupBy(rows, ({ name }) => name);
  return new Map(rounds.map((round) => {
    const places = new Map<string, number>();
    for (const { userId, grade } of namesOf(round.anime, isManga).flatMap((name) => byName.get(name) ?? [])) {
      const place = placeOf(grade === null, grade);
      // A show on Mt. Rushmore can have a grade as well. The mountain is the higher one.
      if (place !== null) places.set(userId, Math.min(place, places.get(userId) ?? place));
    }
    return [round, places];
  }));
}

/** Every show a club is done with, newest first, with the club's grade for the ones its member has graded too. Null for anyone else. */
export async function historyFor(id: string, viewerId: string): Promise<{ name: string; isManga: boolean; rounds: PastRound[] } | null> {
  const club = await db.club.findFirst({ where: { id, ...withMe(viewerId) }, select: { name: true, isManga: true, rounds: { orderBy: LATEST, take: MOST_ROUNDS } } });
  if (!club) return null;
  const rounds = [...(await placesIn(id, viewerId, club.rounds.slice(1), club.isManga))].map(([round, places]): PastRound => {
    const mine = places.get(viewerId) ?? null;
    return { ...toRound(round, club.isManga), graded: places.size, mine, all: mine === null ? null : clubPlace([...places.values()]) };
  });
  return { name: club.name, isManga: club.isManga, rounds };
}

const wasIn = (userId: string) => ({ userId, ...SEEN, OR: [{ leftAt: { not: null } }, { club: { endedAt: { not: null } } }] });

/** The clubs someone was in, the last one first. */
export async function pastClubsOf(userId: string): Promise<PastCard[]> {
  const past = await db.clubMember.findMany({ where: wasIn(userId), select: { leftAt: true, club: { select: { id: true, name: true, isManga: true, endedAt: true, rounds: { orderBy: LATEST, take: MOST_ROUNDS } } } } });
  return past
    .flatMap(({ leftAt, club: { id, name, isManga, endedAt, rounds } }): PastCard[] => {
      const at = leftAt ?? endedAt;
      const seen = rounds.filter(({ startedAt }) => at && startedAt <= at);
      return at && seen[0] ? [{ id, name, show: toShow(seen[0], isManga), count: seen.length, at: at.toISOString(), hasEnded: leftAt === null }] : [];
    })
    .sort((a, b) => b.at.localeCompare(a.at));
}

/** A club someone was in. After leaving it's only what's theirs. When the club ended with them in it, it's everyone's too, for the shows they graded. */
export async function pastClubFor(id: string, viewerId: string): Promise<PastClub | null> {
  const found = await db.clubMember.findFirst({ where: { clubId: id, ...wasIn(viewerId) }, select: { leftAt: true, club: { select: { name: true, isManga: true, endedAt: true, rounds: { orderBy: LATEST, take: MOST_ROUNDS } } } } });
  const at = found?.leftAt ?? found?.club.endedAt;
  if (!found || !at) return null;
  const hasEnded = found.leftAt === null;
  const rounds = found.club.rounds.filter(({ startedAt }) => startedAt <= at);
  const [placesBy, takes] = await Promise.all([
    placesIn(id, viewerId, rounds, found.club.isManga),
    db.clubTake.findMany({
      where: { roundId: { in: rounds.map((round) => round.id) }, isTakenDown: false, ...(hasEnded ? { user: { blocked: null, clubs: { some: { clubId: id, leftAt: null } } } } : { userId: viewerId }) },
      select: { roundId: true, userId: true, text: true, user: { select: { name: true } } },
    }),
  ]);
  const byRound = Map.groupBy(takes, ({ roundId }) => roundId);
  const shows = [...placesBy].map(([round, places]): PastShow => {
    const mine = places.get(viewerId) ?? null;
    const isOpen = hasEnded && mine !== null;
    return {
      id: round.id,
      show: toShow(round, found.club.isManga),
      mine,
      all: isOpen ? clubPlace([...places.values()]) : null,
      takes: (byRound.get(round.id) ?? [])
        // The same as while the club was going: nothing of the others before their own grade.
        .filter(({ userId }) => userId === viewerId || (isOpen && places.has(userId)))
        .map(({ userId, text, user }) => ({ name: user.name, isMe: userId === viewerId, place: places.get(userId) ?? null, text }))
        .sort((a, b) => Number(b.isMe) - Number(a.isMe)),
    };
  });
  return { id, name: found.club.name, at: at.toISOString(), hasEnded, shows };
}

/** Whether someone can be in a club. The others need something to call them, and nobody gets in while they're blocked or not approved yet. */
export async function standingOf(userId: string): Promise<"ok" | "nameless" | "held"> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { handle: true, blocked: { select: { id: true } } } });
  return user?.blocked ? "held" : user?.handle ? "ok" : "nameless";
}

/** Whether someone can see public clubs: too young, not sure because they never said when they were born, or old enough. */
export type Grown = "teen" | "unasked" | "ok";
export async function grownOf(userId: string): Promise<Grown> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { born: true } });
  return !user || isTeen(user.born) ? "teen" : isGrown(user.born) ? "ok" : "unasked";
}

/** How many public clubs fit on a page. */
const CLUBS_ON_PAGE = 24;
/** Anything this short is in the middle of too many titles. */
const SHORTEST_JOINED = 3;

/**
 * Public clubs someone isn't in yet, by the club's name or what it's on right now. The ones with time and room left come first, then the newest.
 * Only for someone `grownOf` says is old enough.
 */
export async function findPublicClubs(viewerId: string, typed: string, page: number): Promise<{ clubs: PublicClub[]; hasMore: boolean }> {
  // The same as `matches` in lib/search.ts: every typed word starts a word, or all of it is in there without the spaces. "one punch" and "onepunch" both find "One-Punch Man".
  const words = wordsOf(typed).slice(0, 8);
  const joined = words.join("");
  const named = Prisma.sql`regexp_replace(normalize(lower(c.name || ' ' || r.title || ' ' || r.names), NFD), '[\\u0300-\\u036f\\u3099\\u309a]', '', 'g')`;
  const spaced = Prisma.sql`' ' || regexp_replace(${named}, '[^[:alnum:]]+', ' ', 'g')`;
  const starts = words.map((word) => Prisma.sql`strpos(${spaced}, ${` ${word}`}) > 0`);
  const fits = words.length === 0 ? Prisma.empty : joined.length <= SHORTEST_JOINED
    ? Prisma.sql`AND ${Prisma.join(starts, " AND ")}`
    : Prisma.sql`AND (${Prisma.join(starts, " AND ")} OR strpos(regexp_replace(${named}, '[^[:alnum:]]+', '', 'g'), ${joined}) > 0)`;
  const rows = await db.$queryRaw<(RoundRow & { clubId: string; name: string; isManga: boolean; most: number; members: number; hasAsked: boolean })[]>`
    SELECT r.*, c.name, c."isManga", c.most, p.members, EXISTS (SELECT 1 FROM club_ask a WHERE a."clubId" = c.id AND a."userId" = ${viewerId}) AS "hasAsked"
    FROM club c
      CROSS JOIN LATERAL (SELECT * FROM club_round WHERE "clubId" = c.id ORDER BY "startedAt" DESC, id LIMIT 1) r
      CROSS JOIN LATERAL (
        SELECT count(*)::int AS members, coalesce(bool_or(m."userId" = ${viewerId}), false) AS "isIn" FROM club_member m
        WHERE m."clubId" = c.id AND m."leftAt" IS NULL AND NOT EXISTS (SELECT 1 FROM blocked b WHERE b."userId" = m."userId")
      ) p
    WHERE c."isPublic" AND c."endedAt" IS NULL AND p.members > 0 AND NOT p."isIn" ${fits}
    ORDER BY r."endsAt" <= now() AT TIME ZONE 'utc', p.members >= c.most, r."startedAt" DESC, c.id
    LIMIT ${CLUBS_ON_PAGE + 1} OFFSET ${(page - 1) * CLUBS_ON_PAGE}`;
  const clubs = rows.slice(0, CLUBS_ON_PAGE).map((row) => ({ id: row.clubId, name: row.name, show: toShow(row, row.isManga), endsAt: row.endsAt.toISOString(), members: row.members, most: row.most, hasAsked: row.hasAsked }));
  return { clubs, hasMore: rows.length > CLUBS_ON_PAGE };
}

/** Whether it's a club anyone who's old enough can ask to join. */
export const isPublicClub = async (id: string): Promise<boolean> => (await db.club.count({ where: { id, isPublic: true, endedAt: null } })) > 0;

/** Null when the link ran out, or the club isn't public. The rest is only for someone who's signed in, and says who runs it but not who else is in it. */
export interface Invite {
  id: string;
  isManga: boolean;
  isMember: boolean;
  /** Why they can't join, in a club that's only for grown-ups. Then there's no `about`. */
  tooYoung: Exclude<Grown, "ok"> | null;
  /** `most` is how many people fit in a public club. */
  about: { name: string; host: string; count: number; show: ClubShow; endsAt: string; days: number; most: number | null; hasAsked: boolean } | null;
}

/** What an invite says before someone asks to join. */
export const inviteFor = (invite: string, viewerId: string | undefined) => aboutClub({ invite, inviteEndsAt: { gt: new Date() } }, viewerId);
/** The same for a public club, which needs no invite. */
export const publicClubFor = (id: string, viewerId: string | undefined) => aboutClub({ id, ...PUBLIC }, viewerId);

async function aboutClub(where: Prisma.ClubWhereUniqueInput, viewerId: string | undefined): Promise<Invite | null> {
  const club = await db.club.findUnique({
    where,
    include: { rounds: { orderBy: LATEST, take: 1 }, members: { where: IN, orderBy: FIRST_IN, select: { userId: true, user: { select: { name: true } } } } },
  });
  const [round] = club?.rounds ?? [];
  const [host] = club?.members ?? [];
  if (!club || !round || !host) return null;
  const isMember = club.members.some(({ userId }) => userId === viewerId);
  const before = { id: club.id, isManga: club.isManga, isMember, tooYoung: null, about: null };
  if (!viewerId) return before;
  const grown = club.most === null || isMember ? "ok" : await grownOf(viewerId);
  if (grown !== "ok") return { ...before, tooYoung: grown };
  const asked = await db.clubAsk.findUnique({ where: { clubId_userId: { clubId: club.id, userId: viewerId } } });
  return {
    ...before,
    // After a no it still says they asked, so nobody has to explain themselves.
    about: { name: club.name, host: host.user.name, count: club.members.length, show: toShow(round, club.isManga), endsAt: round.endsAt.toISOString(), days: club.days, most: club.isPublic ? club.most : null, hasAsked: !!asked && (!asked.isRefused || where.invite === undefined || asked.invite === where.invite) },
  };
}

/** Why something didn't happen, for the page to say. */
export type Refusal = "gone" | "full" | "busy" | "too-many" | "they-have-too-many" | "no-name" | "held" | "not-host" | "has-takes" | "not-picking" | "not-graded" | "no-show" | "taken-down" | "grown-only" | "has-teen" | "too-small" | Problem;
type Answer = { club: string | null } | { refused: Refusal };
const no = (refused: Refusal): Answer => ({ refused });

export type Tx = Prisma.TransactionClient;
type Of<Do extends ClubRequest["do"]> = Extract<ClubRequest, { do: Do }>;

const newInvite = () => ({ invite: newKey(), inviteEndsAt: new Date(Date.now() + INVITE_DAYS * DAY_MS) });

/** One change to a club at a time, so two at once can't get past a limit or both become the first. Null when it's gone. */
export async function hold(tx: Tx, clubId: string): Promise<{ endedAt: Date | null } | null> {
  return (await tx.$queryRaw<{ endedAt: Date | null }[]>`SELECT "endedAt" FROM club WHERE id = ${clubId} FOR UPDATE`)[0] ?? null;
}

const roomIn = ({ isPublic, most }: { isPublic: boolean; most: number | null }): number => (isPublic && most) || MOST_MEMBERS;

/** Only the clubs they're in now count. */
const countClubs = (tx: Tx, userId: string) => tx.clubMember.count({ where: { userId, leftAt: null, club: { endedAt: null } } });

/** Strangers can meet in a public club, so everyone in one has to be a grown-up for sure. */
async function areGrown(tx: Tx, userIds: string[]): Promise<boolean> {
  const people = await tx.user.findMany({ where: { id: { in: userIds } }, select: { born: true } });
  return people.every(({ born }) => isGrown(born));
}

/** Someone is out of a club that goes on without them. */
async function takeOut(tx: Tx, clubId: string, userId: string) {
  await tx.clubWish.deleteMany({ where: { clubId, userId } });
  await tx.clubMember.update({ where: { clubId_userId: { clubId, userId } }, data: { leftAt: new Date() } });
}

/** Nothing happens in it after this. Whoever is in it now keeps it with their past clubs. */
export async function close(tx: Tx, clubId: string) {
  await tx.clubAsk.deleteMany({ where: { clubId } });
  await tx.clubWish.deleteMany({ where: { clubId } });
  await tx.club.update({ where: { id: clubId }, data: { endedAt: new Date(), invite: null, inviteEndsAt: null, isPicking: false } });
}

/** Takes a club off someone's past clubs, with what they wrote in it. Once nobody has it anymore, all of it goes. */
async function forget(tx: Tx, userId: string, clubId: string): Promise<Answer> {
  const club = await hold(tx, clubId);
  const { count } = await tx.clubMember.deleteMany({ where: { clubId, userId, ...(!club?.endedAt && { leftAt: { not: null } }) } });
  if (count === 0) return no("gone");
  await tx.clubTake.deleteMany({ where: { userId, round: { clubId } } });
  if ((await tx.clubMember.count({ where: { clubId } })) === 0) await tx.club.delete({ where: { id: clubId } });
  return { club: null };
}

async function start(tx: Tx, userId: string, { name, endsAt, days, isManga, most, ...part }: Of<"start">, show: Named): Promise<Answer> {
  if (most !== null && !(await areGrown(tx, [userId]))) return no("grown-only");
  if ((await countClubs(tx, userId)) >= MOST_CLUBS) return no("too-many");
  const { id } = await tx.club.create({
    data: { id: newKey(), name, isManga, isPublic: most !== null, most, ...newInvite(), days, members: { create: { userId } }, rounds: { create: { id: newKey(), ...toNamed(show), ...toPart(show, isManga, part), endsAt } } },
  });
  return { club: id };
}

/** What's kept as the invite of someone who found the club because it's public. */
const NO_INVITE = "";

/** Puts someone in line. It never lets them in: that takes a yes. */
async function askIn(tx: Tx, userId: string, ask: Of<"ask"> | Of<"ask publicly">): Promise<Answer> {
  const invite = ask.do === "ask" ? ask.invite : NO_INVITE;
  const where: Prisma.ClubWhereUniqueInput = ask.do === "ask" ? { invite, inviteEndsAt: { gt: new Date() } } : { id: ask.club, ...PUBLIC };
  const found = await tx.club.findUnique({ where, select: { id: true } });
  if (!found || !(await hold(tx, found.id))) return no("gone");
  // It may have changed while this was waiting for its turn.
  const club = await tx.club.findUnique({ where, select: { id: true, isPublic: true, most: true, members: { where: IN, select: { userId: true } } } });
  if (!club || club.members.length === 0) return no("gone");
  const clubId = club.id;
  if (club.members.some((one) => one.userId === userId)) return { club: clubId };
  if (club.most !== null && !(await areGrown(tx, [userId]))) return no("grown-only");
  if (club.members.length >= roomIn(club)) return no("full");
  if ((await countClubs(tx, userId)) >= MOST_CLUBS) return no("too-many");
  const before = await tx.clubAsk.findUnique({ where: { clubId_userId: { clubId, userId } } });
  // Being public isn't a way around a no, or around being taken out.
  if (before && (!before.isRefused || ask.do === "ask publicly" || before.invite === invite)) return { club: clubId };
  if ((await tx.clubAsk.count({ where: { clubId, isRefused: false } })) >= MOST_ASKS) return no("busy");
  await tx.clubAsk.upsert({ where: { clubId_userId: { clubId, userId } }, create: { clubId, userId, invite }, update: { invite, isRefused: false, at: new Date() } });
  return { club: clubId };
}

/** Does what someone asked, if it's theirs to do. */
export async function changeClub(userId: string, ask: ClubRequest): Promise<Answer> {
  const standing = await standingOf(userId);
  // Someone who found a public club may not have a name here yet, and can still say that something's wrong with it.
  if (ask.do === "report") return standing === "held" ? no("held") : (await report(userId, ask)) ? { club: ask.club } : no("gone");
  if (standing === "held") return no("held");
  if (standing === "nameless") return no("no-name");
  const problem = ask.do === "take" ? problemIn(ask.text) : ask.do === "start" || ask.do === "edit" ? problemIn(ask.name ?? "") : null;
  if (problem) return no(problem);
  // The catalog can take a while, so it's asked before anything is locked. What it says is all that's kept of a show.
  // What kind of club it is never changes.
  const isManga = ask.do === "start" ? ask.isManga : "club" in ask && !!(await db.club.findUnique({ where: { id: ask.club }, select: { isManga: true } }))?.isManga;
  const show = ask.do === "start" || ask.do === "wish" || ask.do === "pick" || ask.do === "swap" ? await findShow(ask.show, isManga) : null;

  return db.$transaction(async (tx): Promise<Answer> => {
    if (ask.do === "start") return show ? start(tx, userId, ask, show) : no("no-show");
    if (ask.do === "ask" || ask.do === "ask publicly") return askIn(tx, userId, ask);

    const { club: clubId } = ask;
    if (ask.do === "forget") return forget(tx, userId, clubId);
    const held = await hold(tx, clubId);
    if (!held || held.endedAt) return no("gone");
    const [club, members, latest] = await Promise.all([
      tx.club.findUniqueOrThrow({ where: { id: clubId }, select: { isPicking: true, isPublic: true, most: true } }),
      tx.clubMember.findMany({ where: { clubId, ...IN }, orderBy: FIRST_IN, select: { userId: true, user: { select: { handle: true } } } }),
      tx.clubRound.findFirst({ where: { clubId }, orderBy: LATEST }),
    ]);
    if (!latest || !members.some((one) => one.userId === userId)) return no("gone");
    const isHost = members[0]?.userId === userId;
    const done = { club: clubId };

    switch (ask.do) {
      case "leave":
        // The last one to go ends it. Someone who's blocked for now still counts.
        if ((await tx.clubMember.count({ where: { clubId, leftAt: null, userId: { not: userId } } })) === 0) await close(tx, clubId);
        else await takeOut(tx, clubId, userId);
        return { club: null };
      case "end":
        if (!isHost) return no("not-host");
        await close(tx, clubId);
        return { club: null };
      case "invite":
        if (!isHost) return no("not-host");
        await tx.club.update({ where: { id: clubId }, data: newInvite() });
        return done;
      case "answer": {
        if (!isHost) return no("not-host");
        const asker = await tx.clubAsk.findFirst({ where: { clubId, isRefused: false, user: { handle: ask.handle, blocked: null } } });
        if (!asker) return done;
        const key = { clubId, userId: asker.userId };
        if (!ask.isYes) {
          await tx.clubAsk.update({ where: { clubId_userId: key }, data: { isRefused: true } });
          return done;
        }
        if (club.most !== null && !(await areGrown(tx, [asker.userId]))) return no("grown-only");
        if (members.length >= roomIn(club)) return no("full");
        if ((await countClubs(tx, asker.userId)) >= MOST_CLUBS) return no("they-have-too-many");
        await tx.clubAsk.delete({ where: { clubId_userId: key } });
        // Someone who comes back starts at the end of the line, so they don't run it right away.
        await tx.clubMember.upsert({ where: { clubId_userId: key }, create: key, update: { leftAt: null, joinedAt: new Date() } });
        return done;
      }
      case "remove": {
        if (!isHost) return no("not-host");
        const gone = members.find((one) => one.user.handle === ask.handle);
        if (!gone || gone.userId === userId) return done;
        await takeOut(tx, clubId, gone.userId);
        // They may still have the link, and a public club can be found again.
        const refused = { invite: NO_INVITE, isRefused: true };
        await tx.clubAsk.upsert({ where: { clubId_userId: { clubId, userId: gone.userId } }, create: { clubId, userId: gone.userId, ...refused }, update: refused });
        await tx.club.update({ where: { id: clubId }, data: { invite: null, inviteEndsAt: null } });
        return done;
      }
      case "edit":
        if (!isHost) return no("not-host");
        if (ask.most) {
          if (ask.most < members.length) return no("too-small");
          // Someone who's blocked for now can come back, so they count too.
          const everyone = await tx.clubMember.findMany({ where: { clubId, leftAt: null }, select: { userId: true } });
          if (!(await areGrown(tx, everyone.map((one) => one.userId)))) return no("has-teen");
          // Whoever is too young and already asked can't get in anymore. Their own page says why.
          const asks = await tx.clubAsk.findMany({ where: { clubId, isRefused: false }, select: { userId: true, user: { select: { born: true } } } });
          await tx.clubAsk.deleteMany({ where: { clubId, userId: { in: asks.filter(({ user }) => !isGrown(user.born)).map((one) => one.userId) } } });
          await tx.club.update({ where: { id: clubId }, data: { isPublic: true, most: ask.most } });
        } else if (ask.most === null) await tx.club.update({ where: { id: clubId }, data: { isPublic: false } });
        if (ask.name) await tx.club.update({ where: { id: clubId }, data: { name: ask.name } });
        if (ask.endsAt) await tx.clubRound.update({ where: { id: latest.id }, data: { endsAt: ask.endsAt } });
        return done;
      case "picking":
        if (!isHost) return no("not-host");
        await tx.club.update({ where: { id: clubId }, data: { isPicking: ask.isOn } });
        return done;
      case "wish":
        if (!club.isPicking) return no("not-picking");
        if (!show) return no("no-show");
        if ((await tx.clubWish.count({ where: { clubId, userId, anime: { not: show.id } } })) >= MOST_WISHES) return no("too-many");
        await tx.clubWish.createMany({ data: { clubId, userId, ...toColumns(show) }, skipDuplicates: true });
        return done;
      case "unwish":
        await tx.clubWish.deleteMany({ where: { clubId, userId, anime: ask.show } });
        return done;
      case "pick":
        if (!isHost) return no("not-host");
        if (!show) return no("no-show");
        if (!club.isPicking) return no("not-picking");
        await tx.clubRound.create({ data: { id: newKey(), clubId, ...toNamed(show), ...toPart(show, isManga, ask), endsAt: ask.endsAt } });
        await tx.club.update({ where: { id: clubId }, data: { days: ask.days, isPicking: false } });
        await tx.clubWish.deleteMany({ where: { clubId, anime: { in: seasonIds(show.id) } } });
        return done;
      case "swap":
        if (!isHost) return no("not-host");
        if (ask.show === latest.anime) {
          // The same entry in everyone's rankings, so what they graded and wrote stays right.
          await tx.clubRound.update({ where: { id: latest.id }, data: toPart({ ...latest, id: latest.anime }, isManga, ask) });
          return done;
        }
        if (!show) return no("no-show");
        // It's a change of plans, which can't throw away what someone wrote.
        if ((await tx.clubTake.count({ where: { roundId: latest.id } })) > 0) return no("has-takes");
        await tx.clubRound.update({ where: { id: latest.id }, data: { ...toNamed(show), ...toPart(show, isManga, ask) } });
        return done;
      case "take": {
        const round = await tx.clubRound.findFirst({ where: { id: ask.round, clubId } });
        if (!round) return no("gone");
        const mine = (await membersOf(clubId, round, isManga)).find(({ id }) => id === userId);
        if (!mine || placeOf(mine.isFour, mine.grade) === null) return no("not-graded");
        const key = { roundId: round.id, userId };
        if (await tx.clubTake.count({ where: { ...key, isTakenDown: true } })) return no("taken-down");
        if (ask.text === "") await tx.clubTake.deleteMany({ where: key });
        else await tx.clubTake.upsert({ where: { roundId_userId: key }, create: { ...key, text: ask.text }, update: { text: ask.text } });
        return done;
      }
      case "take down": {
        if (!isHost) return no("not-host");
        const writer = members.find((one) => one.user.handle === ask.handle);
        if (writer && writer.userId !== userId) await tx.clubTake.updateMany({ where: { userId: writer.userId, round: { id: ask.round, clubId } }, data: { text: "", isTakenDown: true } });
        return done;
      }
    }
  });
}
