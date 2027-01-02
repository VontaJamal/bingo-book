import { beforeEach, expect, it, vi } from "vitest";

const year = new Date().getUTCFullYear();
const born = (age: number) => (year - age) * 10_000 + 102;
const person = (id: string) => ({ id, name: id, handle: id as string | null, born: born(16) as number | null, blocked: null as { id: string } | null, parents: [] as { parentId: string }[] });
const { row } = vi.hoisted(() => ({ row: {} as Record<string, unknown> }));
vi.mock("./db", () => ({ db: { friend: { findUnique: async () => row } } }));
const { areFriends } = await import("./friends");

let kit = person("kit");
beforeEach(() => {
  kit = person("kit");
  Object.assign(row, { a: "ann", b: "kit", first: person("ann"), second: kit, acceptedAt: new Date(), stoppedBy: null });
});
const see = () => areFriends("ann", "kit");

it("lets two friends under 18 see each other, and nobody who's signed out", async () => {
  expect(await see()).toBe(true);
  expect(await areFriends("ann", undefined)).toBe(false);
  row.acceptedAt = null;
  expect(await see()).toBe(false);
});

it("ends at 18, when one is blocked, and never counts for someone without a birth date", async () => {
  for (const change of [{ born: born(19) }, { born: null }, { blocked: { id: "1" } }]) {
    row.second = { ...kit, ...change };
    expect(await see()).toBe(false);
  }
});

it("needs a connected parent for someone younger than 13", async () => {
  kit.born = born(11);
  expect(await see()).toBe(false);
  kit.parents = [{ parentId: "mom" }];
  expect(await see()).toBe(true);
});

it("stays stopped while the parent who said no is connected", async () => {
  row.stoppedBy = "mom";
  kit.parents = [{ parentId: "mom" }];
  expect(await see()).toBe(false);
  kit.parents = [{ parentId: "dad" }];
  expect(await see()).toBe(true);
});
