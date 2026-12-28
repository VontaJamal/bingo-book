import { createHash } from "node:crypto";
import { mailboxOf } from "../mailbox";
import { db } from "./db";

/** The cookie that knows a browser again. Only a browser someone who's blocked was signed in on gets one. */
export const BROWSER_COOKIE = "seen";
const NEARBY_MS = 24 * 60 * 60 * 1000;

const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const emailKey = (email: string) => hash(`email:${email.trim().toLowerCase()}`);
const mailboxKey = (email: string) => hash(`mailbox:${mailboxOf(email)}`);
const browserKey = (token: string) => hash(`browser:${token}`);

interface Known {
  email: string;
  accounts: { providerId: string; accountId: string }[];
}

/** The address and the accounts that open an account. With one of these, nobody who's blocked gets in. */
const waysOf = ({ email, accounts }: Known): string[] =>
  [emailKey(email), ...accounts.map(({ providerId, accountId }) => hash(`${providerId}:${accountId}`))];

/** What stands for someone in the list of blocked people, so none of it can be read there. */
export const keysOf = (user: Known & { sessions: { token: string }[] }): string[] =>
  [...waysOf(user), mailboxKey(user.email), ...user.sessions.map(({ token }) => browserKey(token))];

/** A network by itself says little, because a family or a school shares one. */
const nearbyKey = (ip: string | null, agent: string | null) =>
  ip && agent && !/^(127\.|10\.|192\.168\.|0{0,4}:)/.test(ip) ? hash(`nearby:${ip} ${agent}`) : null;

export const nearbyOf = (sessions: { ipAddress: string | null; userAgent: string | null }[]): string[] =>
  [...new Set(sessions.flatMap(({ ipAddress, userAgent }) => nearbyKey(ipAddress, userAgent) ?? []))];

export const hasBlockedEmail = async (email: string): Promise<boolean> =>
  (await db.blocked.count({ where: { isHeld: false, keys: { has: emailKey(email) } } })) > 0;

/** Also for a new account that someone who was deleted opened with a Google, Apple or Facebook account from before. */
export async function isBlocked(userId: string): Promise<boolean> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true, accounts: { select: { providerId: true, accountId: true } } } });
  return (await db.blocked.count({ where: { isHeld: false, OR: [{ userId }, ...(user ? [{ keys: { hasSome: waysOf(user) } }] : [])] } })) > 0;
}

/** The new accounts someone could see if they weren't held. Without a name there's nothing to look at yet. */
export const countHeld = (): Promise<number> => db.blocked.count({ where: { isHeld: true, user: { handle: { not: null } } } });

interface Visit {
  /** The sign-in this browser had before, and what `BROWSER_COOKIE` says. */
  token: string | null;
  seen: string | null;
  ip: string | null;
  agent: string | null;
}

/**
 * Holds a new account that looks like someone who's blocked: the same browser, the same mailbox under another address, or the
 * same network and kind of browser within a day of the block. It has to stay this narrow, because the owner looks at each one.
 * Returns the browser's key when that's what gave it away.
 */
export async function holdIfFamiliar(user: { id: string; name: string; email: string }, { token, seen, ip, agent }: Visit): Promise<string | null> {
  const recent = new Date(Date.now() - NEARBY_MS);
  await db.blocked.updateMany({ where: { at: { lt: recent }, NOT: { nearby: { isEmpty: true } } }, data: { nearby: [] } });

  const browsers = [...(token ? [browserKey(token)] : []), ...(seen ? [seen] : [])];
  const nearby = nearbyKey(ip, agent);
  const mailbox = mailboxKey(user.email);
  const found = await db.blocked.findMany({
    where: { isHeld: false, OR: [{ keys: { hasSome: [...browsers, mailbox] } }, ...(nearby ? [{ nearby: { has: nearby } }] : [])] },
    orderBy: { at: "desc" },
  });
  const browser = browsers.find((key) => found.some(({ keys }) => keys.includes(key))) ?? null;
  const why = browser ? "browser" : found.some(({ keys }) => keys.includes(mailbox)) ? "email" : "network";
  const like = found.find(({ keys }) => (why === "network" ? true : keys.includes(browser ?? mailbox)));
  if (!like) return null;
  await db.blocked.create({ data: { userId: user.id, name: user.name, keys: [], isHeld: true, like: like.name, why } });
  return browser;
}
