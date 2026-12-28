import { afterEach, beforeEach, expect, it, vi } from "vitest";

const answer = (ids: number[]) => Response.json({ data: { Page: { media: ids.map((id) => ({ id, title: { english: `Real ${id}`, romaji: null } })) } } });
const idsOf = (init?: RequestInit) => (JSON.parse(init?.body as string) as { variables: { ids: number[] } }).variables.ids;

beforeEach(() => { vi.resetModules(); vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("knows the titles in data/ without asking", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const { learn, titleOf } = await import("./titles");
  await learn([1, 16498]);
  expect([titleOf(1), titleOf(16498)]).toEqual(["Cowboy Bebop", "Attack on Titan"]);
  expect(fetch).not.toHaveBeenCalled();
});

it("asks AniList about the others, fifty at a time and only once", async () => {
  const fetch = vi.fn((_: string, init?: RequestInit) => Promise.resolve(answer(idsOf(init).filter((id) => id !== 900_000_001))));
  vi.stubGlobal("fetch", fetch);
  const { learn, titleOf } = await import("./titles");
  const ids = Array.from({ length: 60 }, (_, i) => 900_000_000 + i);
  await learn(ids);
  await learn(ids);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(titleOf(900_000_059)).toBe("Real 900000059");
  expect(titleOf(900_000_001)).toBeUndefined();
});

it("never falls back to what the browser sent, and leaves AniList alone for a while when it doesn't answer", async () => {
  const fetch = vi.fn(() => Promise.reject(new Error("down")));
  vi.stubGlobal("fetch", fetch);
  const { forOthers } = await import("./titles");
  const saved = { board: null, seen: [{ id: 900_000_000, title: "add me", cover: "", color: null, year: null, isSequel: false }], watch: [] };
  expect((await forOthers([saved]))[0]?.seen[0]?.title).toBe("Untitled");
  await forOthers([saved]);
  expect(fetch).toHaveBeenCalledTimes(1);
});
