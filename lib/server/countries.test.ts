import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { reachOf } from "./countries";

vi.mock("next/cache", () => ({ unstable_cache: (make: unknown) => make }));

const NETFLIX = { provider_name: "Netflix" };
const ask = vi.fn(async (url: string) =>
  Response.json({ results: /watch\/providers\/(tv|movie)$/.test(url) ? [{ ...NETFLIX, display_priorities: { US: 1, JP: 1 } }] : { JP: { flatrate: [NETFLIX] } } }),
);

beforeEach(() => {
  ask.mockClear();
  vi.stubGlobal("fetch", ask);
  vi.stubEnv("TMDB_TOKEN", "a-token");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const asked = () => ask.mock.calls.map(([url]) => url.replace("https://api.themoviedb.org/3/", ""));

it("asks about the season, not the whole series", async () => {
  expect(await reachOf("20958")).toEqual({ Netflix: { on: ["JP"], off: ["US"] } });
  expect(asked()).toEqual(["tv/1429/season/2/watch/providers", "watch/providers/tv"]);
});

it("asks about a film", async () => {
  await reachOf("20954");
  expect(asked()).toEqual(["movie/378064/watch/providers", "watch/providers/movie"]);
});

it("asks nothing without a token, or about what TMDB doesn't have", async () => {
  expect(await reachOf("99999999")).toBeNull();
  expect(await reachOf("constructor")).toBeNull();
  vi.stubEnv("TMDB_TOKEN", "");
  expect(await reachOf("20954")).toBeNull();
  expect(ask).not.toHaveBeenCalled();
});

it("fails when TMDB does", async () => {
  ask.mockImplementationOnce(async () => new Response(null, { status: 401 }));
  await expect(reachOf("20954")).rejects.toThrow("TMDB answered 401");
});
