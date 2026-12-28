import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { homeServicesOf } from "./home-services";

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
  expect(await homeServicesOf("20958", "JP")).toEqual(["Netflix"]);
  expect(asked()).toEqual(["tv/1429/season/2/watch/providers", "watch/providers/tv"]);
});

it("asks about the whole series when that's one anime, like One Piece", async () => {
  await homeServicesOf("21", "JP");
  expect(asked()[0]).toBe("tv/37854/watch/providers");
});

it("asks about a film", async () => {
  await homeServicesOf("20954", "JP");
  expect(asked()).toEqual(["movie/378064/watch/providers", "watch/providers/movie"]);
});

it("asks nothing without a token, or about what TMDB doesn't have", async () => {
  expect(await homeServicesOf("99999999", "JP")).toBeNull();
  expect(await homeServicesOf("constructor", "JP")).toBeNull();
  vi.stubEnv("TMDB_TOKEN", "");
  expect(await homeServicesOf("20954", "JP")).toBeNull();
  expect(ask).not.toHaveBeenCalled();
});

it("fails when TMDB does", async () => {
  ask.mockImplementationOnce(async () => new Response(null, { status: 401 }));
  await expect(homeServicesOf("20954", "JP")).rejects.toThrow("TMDB answered 401");
});
