import { expect, it } from "vitest";
import { type StreamLink, streamsAt, toStreams } from "./streaming";

const link = (site: string, url: string | null, more: Partial<StreamLink> = {}): StreamLink => ({ site, url, notes: null, isDisabled: false, ...more });

it("keeps the four services, always in the same order", () => {
  expect(toStreams([
    link("Amazon Prime Video", "https://www.amazon.com/gp/video/detail/B00R2KO8ZE/"),
    link("Hulu", "http://www.hulu.com/cowboy-bebop"),
    link("Bilibili TV", "https://www.bilibili.tv/play/1"),
    link("Twitter", "https://twitter.com/netflix"),
    link("Netflix", "https://www.netflix.com/title/80001305"),
    link("Crunchyroll", "http://www.crunchyroll.com/cowboy-bebop"),
  ])).toEqual([
    { service: "Crunchyroll", href: "https://www.crunchyroll.com/cowboy-bebop" },
    { service: "Netflix", href: "https://www.netflix.com/title/80001305" },
    { service: "Hulu", href: "https://www.hulu.com/cowboy-bebop" },
    { service: "Prime Video", href: "https://www.amazon.com/gp/video/detail/B00R2KO8ZE/" },
  ]);
});

it("knows Prime Video by both its names, and shows it once", () => {
  expect(toStreams([
    link("Prime Video", "https://www.primevideo.com/detail/1"),
    link("Amazon Prime Video", "https://www.amazon.com/dp/2"),
  ])).toEqual([{ service: "Prime Video", href: "https://www.primevideo.com/detail/1" }]);
});

it("picks the link for everybody over the dub's, but takes the dub's when it's the only one", () => {
  const dub = link("Crunchyroll", "https://www.crunchyroll.com/my-hero-academia-dubs", { notes: "Dub" });
  expect(toStreams([dub, link("Crunchyroll", "https://www.crunchyroll.com/my-hero-academia")])).toEqual([
    { service: "Crunchyroll", href: "https://www.crunchyroll.com/my-hero-academia" },
  ]);
  expect(toStreams([dub])).toHaveLength(1);
});

it("leaves out links that are off, for one country, or not to the service", () => {
  expect(toStreams([
    link("Hulu", "https://www.hulu.com/naruto", { isDisabled: true }),
    link("Netflix", "https://www.netflix.com/title/1", { notes: "IN" }),
    link("Hulu", "https://www.hulu.jp/naruto"),
    link("Crunchyroll", "https://crunchyroll.com.example.test/naruto"),
    link("Crunchyroll", "javascript:alert(1)//crunchyroll.com"),
    link("Crunchyroll", "not an address"),
    link("Crunchyroll", null),
  ])).toEqual([]);
});

it("keeps only the services at home, and searches the ones without a link", () => {
  const streams = [{ service: "Netflix", href: "https://www.netflix.com/title/1" }, { service: "Hulu", href: "https://www.hulu.com/movie/1" }];
  expect(streamsAt(["Hulu", "Crunchyroll"], streams, "A Silent Voice")).toEqual([
    { service: "Crunchyroll", href: "https://www.crunchyroll.com/search?q=A%20Silent%20Voice" },
    { service: "Hulu", href: "https://www.hulu.com/movie/1" },
  ]);
});
