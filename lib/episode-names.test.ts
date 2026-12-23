import { afterEach, expect, it, vi } from "vitest";
import { fetchNames, pageOf, readNames } from "./episode-names";

afterEach(() => vi.unstubAllGlobals());

it("reads the names of episodes", () => {
  expect([...readNames(["Episode 2 - It Didn't Have to Be Magic...", "Episode 1 - The Journey's End"], 28)]).toEqual([
    [2, "It Didn't Have to Be Magic..."],
    [1, "The Journey's End"],
  ]);
});

it("leaves out names that belong to another season", () => {
  expect(readNames(["Episode 25 - Back Again", "Episode 26 - Onwards"], 12).size).toBe(0);
  expect(readNames(["Episode 1 - Start", "Episode 13 - Next Season"], 12).size).toBe(0);
  expect(readNames(["Episode 1 - Start", "Episode 1150 - Sea"], null).size).toBe(2);
});

it("leaves out names that say nothing", () => {
  expect(readNames(["Episode 1 - Episode 1", "Trailer"], 12).size).toBe(0);
});

it("knows which page an episode is on", () => {
  expect([1, 100, 101, 1122].map(pageOf)).toEqual([1, 1, 2, 12]);
});

it("asks for a page of names", async () => {
  const ask = vi.fn(async (_url: string, _init?: RequestInit) => Response.json({ data: [{ mal_id: 101, title: "A Name" }, { mal_id: 102, title: null }, { mal_id: 103, title: "Episode 103" }] }));
  vi.stubGlobal("fetch", ask);
  expect([...(await fetchNames(21, 2))]).toEqual([[101, "A Name"]]);
  expect(ask).toHaveBeenCalledWith("https://api.tenrai.org/v1/anime/21/episodes?page=2", expect.anything());
});

it("carries on after one that fails", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("", { status: 504 })).mockResolvedValueOnce(new Response("", { status: 404 })));
  const [first, second] = await Promise.allSettled([fetchNames(1, 1), fetchNames(2, 1)]);
  expect(first.status).toBe("rejected");
  expect(second).toEqual({ status: "fulfilled", value: new Map() });
});
