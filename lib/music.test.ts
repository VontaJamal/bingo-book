import { describe, expect, it } from "vitest";
import { isMusic, PLAYERS, readMusic, whyNot } from "./music";

const ID = "4cOdK2wGLETKBW3PvgPWqT";
const TRACK = `https://open.spotify.com/track/${ID}`;

describe("a pasted link", () => {
  it.each([
    [`${TRACK}?si=abc123`, TRACK],
    [`  open.spotify.com/track/${ID} `, TRACK],
    [`https://open.spotify.com/intl-de/track/${ID}`, TRACK],
    [`https://open.spotify.com/playlist/${ID}`, `https://open.spotify.com/playlist/${ID}`],
    [`Listen to this: ${TRACK}?si=1 it's great`, TRACK],
    [`<iframe style="border-radius:12px" src="https://open.spotify.com/embed/track/${ID}?utm_source=generator" width="100%"></iframe>`, TRACK],
    ["https://music.apple.com/us/album/never-gonna-give-you-up/1559523357?i=1559523359", "https://music.apple.com/us/song/1559523359"],
    ["https://music.apple.com/jp/album/%E6%AE%8B%E9%85%B7/1559523357", "https://music.apple.com/jp/album/1559523357"],
    ["https://music.apple.com/us/song/never-gonna-give-you-up/1559523359", "https://music.apple.com/us/song/1559523359"],
    ["https://music.apple.com/us/playlist/todays-hits/pl.f4d106fed2bd41149aaacabb233eb5eb", "https://music.apple.com/us/playlist/pl.f4d106fed2bd41149aaacabb233eb5eb"],
    ["https://music.apple.com/us/playlist/mine/pl.u-abc123XYZ", "https://music.apple.com/us/playlist/pl.u-abc123XYZ"],
  ])("reads %s", (pasted, url) => {
    const music = readMusic(pasted);
    expect(music?.url).toBe(url);
    // What's kept reads as itself again, and its player is one the page may show.
    expect(isMusic(url)).toBe(true);
    expect(PLAYERS).toContain(new URL(music?.player ?? "").origin);
  });

  it.each([
    "", "Cruel Angel's Thesis", "https://youtube.com/watch?v=1", "https://open.spotify.com/", "https://open.spotify.com/user/someone",
    "https://open.spotify.com/track/short", `https://open.spotify.com.evil.example/track/${ID}`, `https://evil.example/open.spotify.com.x/track/${ID}`,
    `https://open.spotify.com@evil.example/track/${ID}`, "javascript:alert(1)", "https://music.apple.com/us/artist/rick-astley/669771",
    "https://music.apple.com/library/playlist/p.abc", "https://music.apple.com/us/album/x/1?i=abc", "https://music.apple.com/us/playlist/x/pl.",
  ])("refuses %j", (pasted) => expect(readMusic(pasted)).toBeNull());
});

it.each([null, 1, {}, `${TRACK}?si=1`, `${TRACK} onload=x`, `http://open.spotify.com/track/${ID}`, `open.spotify.com/track/${ID}`])("only keeps the tidy address, not %j", (value) =>
  expect(isMusic(value)).toBe(false));

it("says what to do about a link that can't work", () => {
  expect(whyNot("https://spotify.link/abc")).toContain("short link");
  expect(whyNot("https://music.apple.com/library/playlist/p.abc")).toContain("your own library");
  expect(whyNot("hello")).toContain("Spotify or Apple Music");
});
