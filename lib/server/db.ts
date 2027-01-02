import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { IS_LOCAL } from "./local";
import { checkTestDatabase } from "./test-database";
import { IS_WORKER } from "./worker";

// Trying things out on a computer should never change what's on the live site.
if (IS_LOCAL) checkTestDatabase(process.env.DATABASE_URL);

// Cloudflare doesn't let one visitor's request use a connection that another one opened.
// Anywhere else one stays open for a minute, because opening one takes longer than asking it something.
const connect = () => new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, maxUses: IS_WORKER ? 1 : undefined, idleTimeoutMillis: 60_000 }) });

// `next dev` reloads this file on every change, and each copy would open its own connections.
const kept = globalThis as { db?: ReturnType<typeof connect> };

export const db = (kept.db ??= connect());
