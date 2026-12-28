import { describe, expect, it } from "vitest";
import { isMusic, PLAYERS, readMusic, toLookUp, whyNot } from "./music";
import { lookUp } from "./server/music";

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

  const VIDEO = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
  it.each([
    ["https://youtu.be/dQw4w9WgXcQ?si=abc", VIDEO],
    ["https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=RDAMVM", VIDEO],
    ["https://m.youtube.com/watch?app=desktop&v=dQw4w9WgXcQ", VIDEO],
    ["https://www.youtube.com/shorts/dQw4w9WgXcQ", VIDEO],
    ["https://music.youtube.com/playlist?list=OLAK5uy_abcdefghijklmnop", "https://www.youtube.com/playlist?list=OLAK5uy_abcdefghijklmnop"],
    ["https://soundcloud.com/forss/flickermood?utm_source=clipboard", "https://soundcloud.com/forss/flickermood"],
    ["https://soundcloud.com/sora-shay/sets/anime-lofi", "https://soundcloud.com/sora-shay/sets/anime-lofi"],
    ["https://soundcloud.com/forss", "https://soundcloud.com/forss"],
    ['<iframe src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/293&amp;color=%23ff5500"></iframe>', "https://api.soundcloud.com/tracks/293"],
    ["https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/soundcloud%253Atracks%253A293&x=1", "https://api.soundcloud.com/tracks/293"],
    ["https://tidal.com/browse/track/156732851?u", "https://tidal.com/track/156732851"],
    ["https://listen.tidal.com/album/75413011/track/75413016", "https://tidal.com/track/75413016"],
    ["https://tidal.com/playlist/36ea71a8-445e-41a4-82ab-6628c581535d", "https://tidal.com/playlist/36ea71a8-445e-41a4-82ab-6628c581535d"],
    ["https://www.deezer.com/us/track/3135556?host=0", "https://www.deezer.com/track/3135556"],
    ["https://music.amazon.com/albums/B07TD4FKCQ", "https://music.amazon.com/albums/B07TD4FKCQ"],
    ["https://music.amazon.co.jp/albums/B07TD4FKCQ?trackAsin=B095HFZH8T&do=play", "https://music.amazon.co.jp/tracks/B095HFZH8T"],
    ["https://audiomack.com/akihabara-lofi/song/cozy-relaxing-anime-music", "https://audiomack.com/akihabara-lofi/song/cozy-relaxing-anime-music"],
    ["https://audiomack.com/embed/song/akihabara-lofi/cozy", "https://audiomack.com/akihabara-lofi/song/cozy"],
    ["https://www.mixcloud.com/spartacus/party-time/", "https://www.mixcloud.com/spartacus/party-time/"],
    ["https://bandcamp.com/EmbeddedPlayer/v=2/album=3656183138/size=large/", "https://bandcamp.com/EmbeddedPlayer/album=3656183138"],
    ["https://bandcamp.com/EmbeddedPlayer/album=1/size=large/track=3220102216/", "https://bandcamp.com/EmbeddedPlayer/track=3220102216"],
  ])("plays %s", (pasted, url) => {
    expect(readMusic(pasted)?.url).toBe(url);
    expect(isMusic(url)).toBe(true);
    expect(PLAYERS).toContain(new URL(readMusic(url)?.player ?? "").origin);
  });

  it.each([
    ["https://someone.bandcamp.com/album/some-songs?from=x", "https://someone.bandcamp.com/album/some-songs"],
    ["https://www.pandora.com/artist/lisa/gurenge/gurenge/TRabc", "https://www.pandora.com/artist/lisa/gurenge/gurenge/TRabc"],
    ["https://open.qobuz.com/track/12345", "https://open.qobuz.com/track/12345"],
    ["https://music.amazon.com/user-playlists/870e0b4c48844f55bc4dd6e3fc051b39jajp", "https://music.amazon.com/user-playlists/870e0b4c48844f55bc4dd6e3fc051b39jajp"],
  ])("only links to %s", (pasted, url) => {
    expect(readMusic(pasted)).toMatchObject({ url, player: null });
    expect(isMusic(url)).toBe(true);
  });

  it.each([
    "", "Cruel Angel's Thesis", "https://youtube.com/watch?v=1", "https://www.youtube.com/@someone", "https://www.youtube.com/playlist?list=RDdQw4w9WgXcQ", "https://soundcloud.com/discover", "https://soundcloud.com/forss/likes", "https://soundcloud.com/a/b/s-secret", "https://tidal.com/artist/1", "https://www.amazon.com/dp/B07TD4FKCQ", "https://music.amazon.evil.example/albums/B07TD4FKCQ", "https://bandcamp.com/discover", "https://a.bandcamp.com.evil.example/album/x", "https://mixcloud.com/spartacus/", "https://audiomack.com/someone", "https://example.com/song.mp3", "https://open.spotify.com/", "https://open.spotify.com/user/someone",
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
  expect(whyNot("hello")).toContain("from a music service");
});

describe("looking up a link", () => {
  /** Answers from a list of pages, and fails for any address that isn't on it. */
  const web = (pages: Record<string, { to?: string; page?: string }>) => {
    const asked: string[] = [];
    const ask = (async (address: string) => {
      asked.push(address);
      const found = pages[address];
      if (!found) throw new Error(`Asked for ${address}`);
      return new Response(found.page ?? null, { status: found.to ? 302 : 200, headers: found.to ? { location: found.to } : {} });
    }) as unknown as typeof fetch;
    return { ask, asked };
  };

  it("follows a short link", async () => {
    const { ask } = web({ "https://on.soundcloud.com/abc": { to: "https://soundcloud.com/forss/flickermood?ref=x" } });
    expect((await lookUp("Listen https://on.soundcloud.com/abc", ask))?.url).toBe("https://soundcloud.com/forss/flickermood");
  });

  it("follows Spotify's two steps, also when the last one is a page", async () => {
    const { ask } = web({ "https://spotify.link/a": { to: "https://spotify.app.link/a?x=1" }, "https://spotify.app.link/a?x=1": { page: `<script>window.top.location.replace("${TRACK}?si=1")</script>` } });
    expect((await lookUp("https://spotify.link/a", ask))?.url).toBe(TRACK);
  });

  it("finds the player on a Bandcamp page, and not somebody else's album", async () => {
    const page = '<a href="https://other.bandcamp.com/album/x"></a><meta property="og:video" content="https://bandcamp.com/EmbeddedPlayer/v=2/album=3656183138/size=large/">';
    const { ask } = web({ "https://someone.bandcamp.com/album/y": { page } });
    expect((await lookUp("https://someone.bandcamp.com/album/y", ask))?.url).toBe("https://bandcamp.com/EmbeddedPlayer/album=3656183138");
  });

  it("never opens any other address", async () => {
    const { ask, asked } = web({ "https://on.soundcloud.com/abc": { to: "http://169.254.169.254/latest/meta-data" }, "https://on.soundcloud.com/loop": { to: "/loop" } });
    expect(await lookUp("https://on.soundcloud.com/abc", ask)).toBeNull();
    expect(await lookUp("https://example.com/x", ask)).toBeNull();
    expect(toLookUp("https://spotify.link.evil.example/a")).toBeNull();
    expect(asked).toEqual(["https://on.soundcloud.com/abc"]);
    expect(await lookUp("https://on.soundcloud.com/loop", ask)).toBeNull();
    expect(asked.length).toBeLessThan(6);
  });
});
