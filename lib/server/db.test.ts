import { afterEach, expect, it, vi } from "vitest";
import { isLocalDatabase } from "../local-database";

const LIVE = "postgresql://me:secret@ep-one.example/site?sslmode=require";
const LOCAL = "postgresql://me@localhost:5432/site";

const worker = vi.hoisted(() => ({ IS_WORKER: false }));
vi.mock("./worker", () => worker);
vi.mock("../../generated/prisma/client", () => ({ PrismaClient: class {} }));

function load(DATABASE_URL: string, BETTER_AUTH_URL: string, isWorker = false) {
  vi.resetModules();
  delete (globalThis as { db?: unknown }).db;
  worker.IS_WORKER = isWorker;
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("DATABASE_URL", DATABASE_URL);
  vi.stubEnv("BETTER_AUTH_URL", BETTER_AUTH_URL);
  return import("./db");
}

afterEach(() => {
  vi.unstubAllEnvs();
  delete (globalThis as { db?: unknown }).db;
});

it("knows which databases are on this computer", () => {
  for (const address of [LOCAL, "postgresql://me@127.0.0.1:5544/site", "postgresql://me@[::1]/site"]) expect(isLocalDatabase(address)).toBe(true);
  for (const address of [LIVE, "postgresql://localhost@ep-one.example/localhost", "postgresql://me@localhost.example/site", "not an address", ""]) expect(isLocalDatabase(address)).toBe(false);
});

it("doesn't open an online database from localhost, or show its address", async () => {
  const error = await load(LIVE, "http://localhost:3000").catch((thrown: Error) => thrown);
  expect(error).toBeInstanceOf(Error);
  expect((error as Error).message).toContain("on this computer");
  expect((error as Error).message).not.toContain("secret");
});

it("opens one on this computer, and starts without any", async () => {
  await expect(load(LOCAL, "http://localhost:3000")).resolves.toBeDefined();
  await expect(load("", "http://localhost:3000")).resolves.toBeDefined();
});

it("leaves the live site alone", async () => {
  await expect(load(LIVE, "https://kageville.com", true)).resolves.toBeDefined();
});
