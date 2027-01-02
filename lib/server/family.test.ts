import { beforeEach, expect, it, vi } from "vitest";

const year = new Date().getUTCFullYear();
const [ADULT, TEEN] = [19800409, (year - 15) * 10_000 + 102];
const { rows, kid } = vi.hoisted(() => ({
  rows: [] as { parentId: string; acceptedAt: Date | null }[],
  kid: { id: "kid", name: "Kit", handle: "kit", born: 0 as number | null, isPrivate: false, isListed: false, blocked: null, collection: null, email: "", emailVerified: false },
}));
vi.mock("./auth", () => ({ isOwner: () => false }));
vi.mock("./taste", () => ({ syncTaste: async () => {} }));
vi.mock("./titles", () => ({ forOthers: async (all: unknown[]) => all }));
vi.mock("./connections", () => ({ offerFor: async () => "none" }));
vi.mock("./friends", () => ({ areFriends: async () => false, friendIdsOf: async () => new Set(), friendsOfKids: async () => new Map() }));
vi.mock("./db", () => ({ db: {
  activity: { findMany: async () => [] },
  user: { findUnique: async () => kid },
  family: {
    count: async ({ where }: { where: { parentId: string } }) => rows.filter((row) => row.acceptedAt && row.parentId === where.parentId).length,
    findMany: async () => rows.filter((row) => row.acceptedAt).map(() => ({ role: "mom" })),
    findUnique: async () => ({ parentId: rows[0]?.parentId ?? null, acceptedAt: rows[0]?.acceptedAt ?? null, code: rows[0] && !rows[0].acceptedAt ? "012345" : null, endsAt: new Date(Date.now() + 1000), kid }),
  },
} }));
const { profileFor } = await import("./profile");
const { openedBy } = await import("./family");

beforeEach(() => { rows.length = 0; kid.born = TEEN; kid.isPrivate = false; });

it("shows a kid's profile to the parent they let in and nobody else", async () => {
  rows.push({ parentId: "mom", acceptedAt: new Date() }, { parentId: "stranger", acceptedAt: null });
  // Private from before they gave their age doesn't matter: they let this person in.
  for (const isPrivate of [false, true]) {
    kid.isPrivate = isPrivate;
    for (const other of [undefined, "stranger", "anyone"]) expect(await profileFor("kit", other)).toBe("private");
    // No way to connect, and not who else can see it.
    expect(await profileFor("kit", "mom")).toMatchObject({ name: "Kit", isTeen: true, offer: null, parents: [] });
    expect(await profileFor("kit", "kid")).toMatchObject({ isMine: true, parents: ["mom"] });
  }
});

it("stops at 18, when their own switch decides", async () => {
  rows.push({ parentId: "mom", acceptedAt: new Date() });
  kid.born = ADULT;
  kid.isPrivate = true;
  expect(await profileFor("kit", "mom")).toBe("private");
});

it("doesn't say whose link it is before the kid has finished it", async () => {
  const mom = { id: "mom", born: ADULT, blocked: null };
  expect(await openedBy(mom, "key")).toEqual({ is: "new" });
  for (const born of [TEEN, null]) expect(await openedBy({ ...mom, born }, "key")).toEqual({ is: "not for you" });
  rows.push({ parentId: "mom", acceptedAt: null });
  expect(await openedBy(mom, "key")).toEqual({ is: "opened", code: "012345" });
  expect(await openedBy({ ...mom, id: "stranger" }, "key")).toEqual({ is: "gone" });
  rows[0]!.acceptedAt = new Date();
  expect(await openedBy(mom, "key")).toEqual({ is: "done", name: "Kit", handle: "kit" });
});
