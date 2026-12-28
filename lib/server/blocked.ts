import { createHash } from "node:crypto";
import { db } from "./db";

const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const emailKey = (email: string) => hash(`email:${email.trim().toLowerCase()}`);

/** What stands for someone in the list of blocked people: their address and every account they sign in with, so none of it can be read there. */
export const keysOf = ({ email, accounts }: { email: string; accounts: { providerId: string; accountId: string }[] }): string[] =>
  [emailKey(email), ...accounts.map(({ providerId, accountId }) => hash(`${providerId}:${accountId}`))];

export const hasBlockedEmail = async (email: string): Promise<boolean> =>
  (await db.blocked.count({ where: { keys: { has: emailKey(email) } } })) > 0;

/** Also for a new account that someone who was deleted opened with a Google, Apple or Facebook account from before. */
export async function isBlocked(userId: string): Promise<boolean> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true, accounts: { select: { providerId: true, accountId: true } } } });
  return (await db.blocked.count({ where: { OR: [{ userId }, ...(user ? [{ keys: { hasSome: keysOf(user) } }] : [])] } })) > 0;
}
