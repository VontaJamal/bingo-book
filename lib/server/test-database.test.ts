import { afterEach, expect, it, vi } from "vitest";
import { isTestDatabase } from "./test-database";

const LIVE = "postgresql://me:secret@ep-one.example/site?sslmode=require";
const TEST = `${LIVE}&application_name=kageville-test`;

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

it("knows a test database by its mark, or by being on this computer", () => {
  expect(isTestDatabase(TEST)).toBe(true);
  expect(isTestDatabase("postgresql://me@localhost:5432/site")).toBe(true);
  expect(isTestDatabase(LIVE)).toBe(false);
  expect(isTestDatabase(`${LIVE}&application_name=kageville-test-not`)).toBe(false);
  expect(isTestDatabase("postgresql://application_name=kageville-test@ep-one.example/site")).toBe(false);
  expect(isTestDatabase("not an address")).toBe(false);
});

it("doesn't open the live database from a computer", async () => {
  await expect(load(LIVE, "http://localhost:3000")).rejects.toThrow("has to be a test database");
  await expect(load(TEST, "http://localhost:3000")).resolves.toBeDefined();
});

it("doesn't show the address in the error", async () => {
  await expect(load(LIVE, "http://localhost:3000")).rejects.not.toThrow("secret");
});

it("leaves the live site alone", async () => {
  await expect(load(LIVE, "https://kageville.com", true)).resolves.toBeDefined();
});

it("starts without a database", async () => {
  await expect(load("", "http://localhost:3000")).resolves.toBeDefined();
});
