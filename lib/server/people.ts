import { Prisma } from "../../generated/prisma/client";
import { EMPTY } from "../board";
import { fourOf, type Person, toPattern } from "../people";
import { SHOWS, START } from "../shows";
import { isOwner } from "./auth";
import { db } from "./db";

export const PER_PAGE = 24;

interface Row {
  id: string;
  name: string;
  handle: string;
  email: string;
  emailVerified: boolean;
  four: unknown;
  whole: unknown;
  /** Only the shows on Mt. Rushmore. */
  seen: unknown;
  graded: number;
  watching: string | null;
}

/**
 * People who said yes to being found, the ones who changed something last first. A search looks at names
 * and handles, never at email addresses. The database picks what a card needs out of each collection,
 * because a whole one can be megabytes.
 */
export async function findPeople(search: string, page: number, viewerId: string | undefined): Promise<{ people: Person[]; hasMore: boolean }> {
  const pattern = toPattern(search);
  const named = search ? Prisma.sql`AND (u.name ILIKE ${pattern} OR u.handle ILIKE ${pattern})` : Prisma.empty;
  const rows = await db.$queryRaw<Row[]>`
    WITH found AS MATERIALIZED (
      SELECT u.id, u.name, u.handle, u.email, u."emailVerified", c."updatedAt" AS changed
      FROM "user" u LEFT JOIN collection c ON c."userId" = u.id
      WHERE u."isListed" AND NOT u."isPrivate" AND u.handle IS NOT NULL ${named}
      ORDER BY changed DESC NULLS LAST, u.id
      LIMIT ${PER_PAGE + 1} OFFSET ${(page - 1) * PER_PAGE}
    )
    SELECT f.id, f.name, f.handle, f.email, f."emailVerified",
      c.board->'four' AS four,
      c.board->'whole' AS whole,
      (SELECT json_agg(one) FROM json_array_elements(c.seen) one
        WHERE 'anime-' || (one->>'id') IN (SELECT json_array_elements_text(c.board->'four'))) AS seen,
      (SELECT count(*)::int FROM json_object_keys(c.board->'grades'))
        + coalesce(json_array_length(c.board->'four'), 0) AS graded,
      (SELECT one->>'title' FROM json_array_elements(c.watch) WITH ORDINALITY AS list(one, place)
        WHERE one->'episode' IS NOT NULL ORDER BY place DESC LIMIT 1) AS watching
    FROM found f LEFT JOIN collection c ON c."userId" = f.id
    ORDER BY f.changed DESC NULLS LAST, f.id`;

  const people = await Promise.all(rows.slice(0, PER_PAGE).map(async (row): Promise<Person> => {
    const { id, name, handle, watching } = row;
    const about = { name, handle, watching, isMe: id === viewerId };
    // The owner's board starts from the list in data/, so what they saved isn't all of it.
    if (isOwner(row)) {
      const saved = await db.collection.findUnique({ where: { userId: id }, select: { board: true, seen: true } });
      return { ...about, ...fourOf(SHOWS, START, saved ?? { board: null, seen: [] }) };
    }
    const { four } = fourOf([], EMPTY, { board: { four: row.four, whole: row.whole }, seen: row.seen });
    return { ...about, four, graded: row.graded };
  }));
  return { people, hasMore: rows.length > PER_PAGE };
}
