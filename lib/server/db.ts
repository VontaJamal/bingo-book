import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { isLocalDatabase } from "../local-database";
import { IS_LOCAL } from "./local";
import { IS_WORKER } from "./worker";

// Trying things out on a computer should never change what's on the live site.
const { DATABASE_URL } = process.env;
if (IS_LOCAL && DATABASE_URL && !isLocalDatabase(DATABASE_URL)) throw new Error("On localhost, DATABASE_URL has to be a database on this computer, so the live one stays as it is");

// Cloudflare doesn't let one visitor's request use a connection that another one opened.
// Anywhere else one stays open for a minute, because opening one takes longer than asking it something.
const connect = () => new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL, maxUses: IS_WORKER ? 1 : undefined, idleTimeoutMillis: 60_000 }) });

// `next dev` reloads this file on every change, and each copy would open its own connections.
const kept = globalThis as { db?: ReturnType<typeof connect> };

export const db = (kept.db ??= connect());
