import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";

const connect = () => new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

// `next dev` reloads this file on every change, and each copy would open its own connections.
const kept = globalThis as { db?: ReturnType<typeof connect> };

export const db = (kept.db ??= connect());
