import { beforeEach, expect, it, vi } from "vitest";

const { user, done } = vi.hoisted(() => ({ user: { born: null as number | null, createdAt: new Date() }, done: [] as string[] }));
vi.mock("./taste", () => ({ syncTaste: async () => { done.push("left the Village"); } }));
vi.mock("./db", () => ({ db: {
  $transaction: async (steps: Promise<unknown>[]) => Promise.all(steps),
  blocked: { deleteMany: async () => { done.push("line deleted"); } },
  user: {
    findUniqueOrThrow: async () => user,
    deleteMany: async () => { done.push("deleted"); },
    updateMany: async ({ data }: { data: object }) => { done.push(JSON.stringify(data)); return { count: 1 }; },
  },
} }));
const { isWaiting, saveBorn } = await import("./born");

const NEW = new Date("2030-01-02T00:00:00Z");
const OLD = new Date("2026-12-01T00:00:00Z");
const year = new Date().getUTCFullYear();
const [ADULT, TEEN, CHILD] = [19900409, (year - 15) * 10_000 + 102, (year - 8) * 10_000 + 102];

beforeEach(() => { done.length = 0; user.born = null; });

it("keeps someone new, or deletes all of their account when they're too young", async () => {
  user.createdAt = NEW;
  expect(await isWaiting("a")).toBe(true);
  expect(await saveBorn("a", ADULT, false)).toBe(true);
  expect(done.splice(0)).toEqual([`{"born":${ADULT}}`]);
  expect(await saveBorn("a", CHILD, false)).toBe(false);
  expect(done.splice(0)).toEqual(["line deleted", "deleted"]);
  // Another year right after that doesn't help.
  expect(await saveBorn("a", ADULT, true)).toBe(false);
  expect(done).toEqual(["line deleted", "deleted"]);
});

it("never deletes an account from before the question", async () => {
  user.createdAt = OLD;
  expect(await isWaiting("a")).toBe(false);
  for (const [born, wasTooYoung] of [[CHILD, false], [TEEN, true]] as const) {
    expect(await saveBorn("a", born, wasTooYoung)).toBe(true);
    expect(done.splice(0)).toEqual([`{"born":${born},"isListed":false}`, "left the Village"]);
  }
});

it("doesn't change an answer, or delete anyone who has one", async () => {
  user.createdAt = NEW;
  user.born = ADULT;
  expect(await saveBorn("a", CHILD, true)).toBe(true);
  expect(done).toEqual([]);
});
