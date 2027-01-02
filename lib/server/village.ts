import { Prisma } from "../../generated/prisma/client";
import { grownUp, isTeen } from "../age";
import { type Asked, compare, LAST_LIKED, type Ranked } from "../alike";
import { EMPTY, SPOTS } from "../board";
import { fromRow } from "../saved-data";
import { SHOWS, START } from "../shows";
import { labelFrom, toCover } from "../titles";
import { fourOf, type Person, type TopShow, type Who } from "../village";
import { isOwner } from "./auth";
import { db } from "./db";
import { forOthers, learn, titleOf } from "./titles";

const PER_PAGE = 24;
const MOST_ALIKE = 6;
/** How many of the likeliest are looked at closely. */
const MOST_COMPARED = 60;
const MOST_TOP = 30;

/** People whose profile others can open: not private, not blocked, and old enough. It's made for each question, because people get older. */
const canBeSeen = () => {
  const { full, day, month } = grownUp();
  return Prisma.sql`NOT u."isPrivate" AND u.handle IS NOT NULL AND (u.born IS NULL OR u.born < ${month} OR u.born BETWEEN ${full} AND ${day})
  AND NOT EXISTS (SELECT 1 FROM blocked WHERE blocked."userId" = u.id)`;
};

/**
 * People who said yes to being found and have a whole Mt. Rushmore, which keeps empty and spam profiles out. Every list of
 * people here goes through this, and nobody who's blocked or too young is in it. A few shows aren't in the catalog, so they aren't in taste, but they're on the board. The
 * owner's board isn't saved until they change it, and then only taste has it.
 */
const canBeFound = () => Prisma.sql`u."isListed" AND ${canBeSeen()}
  AND EXISTS (SELECT 1 FROM taste one WHERE one."userId" = u.id AND one.place = 0)
  AND greatest(
    (SELECT count(DISTINCT four.show) FROM taste four WHERE four."userId" = u.id AND four.place = 0),
    (SELECT json_array_length(mine.board->'four') FROM collection mine WHERE mine."userId" = u.id)) >= ${SPOTS}`;

interface Row {
  id: string;
  name: string;
  handle: string;
  email: string;
  emailVerified: boolean;
  four: unknown;
  whole: unknown;
  favorite: unknown;
  /** Only the shows on Mt. Rushmore and the favorite. */
  seen: unknown;
  graded: number;
  /** The catalog id of the last one they started. */
  watching: string | null;
}

/** Cards for these people, in this order. The database picks what a card needs out of each collection, because a whole one can be megabytes. */
async function cardsOf(ids: string[], viewerId: string | undefined, more?: Map<string, Partial<Pick<Person, "why" | "place">>>, who = canBeFound()): Promise<Person[]> {
  if (ids.length === 0) return [];
  const rows = await db.$queryRaw<Row[]>`
    SELECT u.id, u.name, u.handle, u.email, u."emailVerified",
      c.board->'four' AS four,
      c.board->'whole' AS whole,
      c.board->'favorite' AS favorite,
      (SELECT json_agg(one) FROM json_array_elements(c.seen) one
        WHERE 'anime-' || (one->>'id') IN (SELECT json_array_elements_text(c.board->'four'))
          OR 'anime-' || (one->>'id') = c.board->'favorite'->>'name') AS seen,
      (SELECT count(*)::int FROM json_object_keys(c.board->'grades'))
        + coalesce(json_array_length(c.board->'four'), 0) AS graded,
      (SELECT one->>'id' FROM json_array_elements(c.watch) WITH ORDINALITY AS list(one, place)
        WHERE one->'episode' IS NOT NULL ORDER BY place DESC LIMIT 1) AS watching
    FROM "user" u LEFT JOIN collection c ON c."userId" = u.id
    WHERE u.id = ANY(${ids}) AND ${who}`;

  await learn(rows.flatMap(({ watching }) => (watching ? Number(watching) : [])));
  const saved = await forOthers(await Promise.all(rows.map(async (row) => {
    // The owner's board starts from the list in data/, so what they saved isn't all of it.
    const whole = isOwner(row) && (await db.collection.findUnique({ where: { userId: row.id } }));
    return fromRow(whole || { board: { four: row.four ?? [], whole: row.whole ?? undefined, favorite: row.favorite ?? undefined }, seen: row.seen ?? [], watch: [] });
  })));
  const cards = rows.map((row, i): [string, Person] => {
    const { id, name, handle } = row;
    const about = { name, handle, watching: (row.watching && titleOf(Number(row.watching))) || null, isMe: id === viewerId, why: null, place: null, ...more?.get(id) };
    if (isOwner(row)) return [id, { ...about, ...fourOf(SHOWS, START, saved[i]!) }];
    return [id, { ...about, ...fourOf([], EMPTY, saved[i]!), graded: row.graded }];
  });
  const byId = new Map(cards);
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/** The name and Mt. Rushmore of these people, by handle. They don't have to be in the Village, but nobody private, blocked or too young is here. */
export async function fourFor(ids: string[]): Promise<Map<string, Pick<Person, "name" | "handle" | "four">>> {
  const cards = await cardsOf(ids, undefined, undefined, canBeSeen());
  return new Map(cards.map(({ name, handle, four }) => [handle, { name, handle, four }]));
}

const pageOf = (page: number) => Prisma.sql`LIMIT ${PER_PAGE + 1} OFFSET ${(page - 1) * PER_PAGE}`;

/** Everyone, the ones who changed something last first. */
export async function findPeople(page: number, viewerId: string | undefined): Promise<{ people: Person[]; hasMore: boolean }> {
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT u.id FROM "user" u LEFT JOIN collection c ON c."userId" = u.id
    WHERE ${canBeFound()}
    ORDER BY c."updatedAt" DESC NULLS LAST, u.id ${pageOf(page)}`;
  return { people: await cardsOf(rows.slice(0, PER_PAGE).map(({ id }) => id), viewerId), hasMore: rows.length > PER_PAGE };
}

/** The handle behind an ID someone gave out. Like their link, it works without being in the Village, but not for a private or blocked profile, or a teen's. */
export async function handleFor(code: string, viewerId: string | undefined): Promise<string | null> {
  const user = await db.user.findUnique({ where: { code }, select: { id: true, handle: true, isPrivate: true, born: true, blocked: { select: { id: true } } } });
  return user && !user.blocked && ((!user.isPrivate && !isTeen(user.born)) || user.id === viewerId) ? user.handle : null;
}

/** Who likes one of these anime, by itself or as part of a franchise. Mt. Rushmore goes first, then the best grades. */
async function whoLikes(ids: number[], limit: Prisma.Sql) {
  return db.$queryRaw<(Who & { id: string })[]>`
    SELECT u.id, u.name, u.handle, min(t.place) AS place
    FROM taste t JOIN "user" u ON u.id = t."userId" LEFT JOIN collection c ON c."userId" = u.id
    WHERE t.anime = ANY(${ids}::int[]) AND t.place <= ${LAST_LIKED} AND ${canBeFound()}
    GROUP BY u.id, c."updatedAt"
    ORDER BY place, c."updatedAt" DESC NULLS LAST, u.id ${limit}`;
}

/** The first few, for the page of a show. */
export async function firstWith(ids: number[], most: number): Promise<{ people: Who[]; hasMore: boolean }> {
  const rows = await whoLikes(ids, Prisma.sql`LIMIT ${most + 1}`);
  return { people: rows.slice(0, most).map(({ name, handle, place }) => ({ name, handle, place })), hasMore: rows.length > most };
}

export async function findPeopleWhoLike(ids: number[], page: number, viewerId: string | undefined): Promise<{ label: string | null; people: Person[]; hasMore: boolean }> {
  const [rows, names] = await Promise.all([
    whoLikes(ids, pageOf(page)),
    // What most people call it. Someone with the whole franchise only decides that when nobody has it by itself.
    db.$queryRaw<{ label: string; anime: number }[]>`
      SELECT t.label, min(t.anime) AS anime FROM taste t JOIN "user" u ON u.id = t."userId"
      WHERE t.anime = ANY(${ids}::int[]) AND t.place <= ${LAST_LIKED} AND ${canBeFound()}
      GROUP BY t.label ORDER BY bool_or(t."isMain") DESC, count(*) DESC, t.label LIMIT 1`,
  ]);
  await learn(ids);
  const label = names[0] ? labelFrom(names[0].label, names[0].anime, ids, titleOf) : null;
  const shown = rows.slice(0, PER_PAGE);
  return { label, people: await cardsOf(shown.map(({ id }) => id), viewerId, new Map(shown.map(({ id, place }) => [id, { place }]))), hasMore: rows.length > PER_PAGE };
}

/** The shows the most people like, to start looking from. A franchise counts for its parts, like in the list each one leads to. */
export async function findTopShows(): Promise<TopShow[]> {
  const rows = await db.$queryRaw<TopShow[]>`
    SELECT t.anime, mode() WITHIN GROUP (ORDER BY t.label) FILTER (WHERE t."isMain") AS label,
      mode() WITHIN GROUP (ORDER BY t.cover) FILTER (WHERE t."isMain") AS cover, count(*)::int AS count
    FROM taste t JOIN "user" u ON u.id = t."userId"
    WHERE t.place <= ${LAST_LIKED} AND ${canBeFound()}
    GROUP BY t.anime HAVING bool_or(t."isMain")
    ORDER BY count DESC, count(*) FILTER (WHERE t.place = 0) DESC, label LIMIT ${MOST_TOP}`;
  await learn(rows.map(({ anime }) => anime));
  return rows.map((one) => ({ ...one, label: labelFrom(one.label, one.anime, [one.anime], titleOf), cover: toCover(one.cover) || null }));
}

/** People who like the same shows as someone with this taste, the closest first. */
export async function findAlike(mine: Asked[], viewerId: string | undefined): Promise<Person[]> {
  const parts = mine.flatMap(({ place, ids }) => ids.map((id) => ({ id, place })));
  if (parts.length === 0) return [];
  const ids = parts.map(({ id }) => id);
  const places = parts.map(({ place }) => place);
  // A rough order by what the two have in common picks who's worth comparing.
  const rows = await db.$queryRaw<(Pick<Ranked, "anime" | "show" | "label" | "place"> & { userId: string })[]>`
    WITH mine AS (SELECT * FROM unnest(${ids}::int[], ${places}::int[]) AS m(anime, place)),
    likely AS (
      SELECT t."userId"
      FROM taste t JOIN mine ON mine.anime = t.anime JOIN "user" u ON u.id = t."userId"
      WHERE ${canBeFound()} AND u.id <> ${viewerId ?? ""}
      GROUP BY t."userId"
      ORDER BY 6 * count(DISTINCT t.show) FILTER (WHERE t.place = 0 AND mine.place = 0)
        + 3 * count(DISTINCT t.show) FILTER (WHERE least(t.place, mine.place) = 0 AND greatest(t.place, mine.place) BETWEEN 1 AND 4)
        + count(DISTINCT t.show) FILTER (WHERE abs(greatest(t.place, 1) - greatest(mine.place, 1)) <= 1) DESC, t."userId"
      LIMIT ${MOST_COMPARED}
    )
    SELECT t."userId", t.anime, t.show, t.label, t.place
    FROM taste t JOIN likely ON likely."userId" = t."userId" JOIN mine ON mine.anime = t.anime`;

  await learn(rows.map(({ anime }) => anime));
  const theirs = Map.groupBy(rows, ({ userId }) => userId);
  const closest = [...theirs]
    .flatMap(([id, ranked]) => {
      // A franchise's name can be from the title of any of its parts.
      const byShow = Map.groupBy(ranked, ({ show }) => show);
      const alike = compare(mine, ranked.map((one) => ({ ...one, label: labelFrom(one.label, one.anime, byShow.get(one.show)!.map(({ anime }) => anime), titleOf) })));
      return alike ? [{ id, ...alike }] : [];
    })
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, MOST_ALIKE);
  return cardsOf(closest.map(({ id }) => id), viewerId, new Map(closest.map(({ id, why }) => [id, { why }])));
}
