import { createHash, randomUUID } from "node:crypto";
import { db } from "./db";
import { IS_WORKER } from "./worker";

/**
 * Whether a change comes from this site's own pages. The sign-in cookie already stays
 * out of requests from other sites, and this holds if that ever changes.
 */
export function isFromHere(request: Request): boolean {
  const here = new URL(process.env.BETTER_AUTH_URL ?? request.url).origin;
  return request.headers.get("origin") === here;
}

/** The text someone sent, or null as soon as it's over the limit, so nobody can fill up the memory. */
export async function readUpTo(request: Request, mostBytes: number): Promise<string | null> {
  if (!request.body) return "";
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    bytes += chunk.byteLength;
    if (bytes > mostBytes) return null;
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

/**
 * Counts one try, and says whether it's still within `most` per `seconds`. It shares Better Auth's
 * table, which drops rows after the longest window in lib/server/auth.ts, so don't go over that here.
 */
export async function isWithin(key: string, most: number, seconds: number): Promise<boolean> {
  const now = Date.now();
  const expired = now - seconds * 1000;
  const [row] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limit (id, key, count, "lastRequest") VALUES (${randomUUID()}, ${key}, 1, ${now})
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limit."lastRequest" < ${expired} THEN 1 ELSE rate_limit.count + 1 END,
      "lastRequest" = CASE WHEN rate_limit."lastRequest" < ${expired} THEN ${now} ELSE rate_limit."lastRequest" END
    RETURNING count`;
  return !!row && row.count <= most;
}

/**
 * Counts one for the whole site today, and says whether it's still within `most`. The day ends at midnight UTC, like Resend's.
 * The row carries that time, so Better Auth doesn't drop it before.
 */
export async function isWithinToday(key: string, most: number): Promise<boolean> {
  const day = 24 * 60 * 60 * 1000;
  const end = (Math.floor(Date.now() / day) + 1) * day;
  const [row] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limit (id, key, count, "lastRequest") VALUES (${randomUUID()}, ${`${key}:${end}`}, 1, ${end})
    ON CONFLICT (key) DO UPDATE SET count = rate_limit.count + 1
    RETURNING count`;
  return !!row && row.count <= most;
}

/** Who to count tries for: the account, or else the computer. Only Cloudflare's own header says for sure which one that is. */
export const askerOf = (headers: Headers, userId: string | undefined): string =>
  userId ?? createHash("sha256").update((IS_WORKER && headers.get("cf-connecting-ip")) || "here").digest("hex");
