import { describe, expect, it } from "vitest";
import { readRss, toText } from "./rss";
import type { Source } from "./sources";

const NOW = Date.parse("2026-12-22T01:15:00Z");
const SOURCE: Source = { name: "A Site", feed: "https://site.test/feed", site: "site.test", pictures: [{ host: "pics.test", folder: "/ours/" }] };

const read = (...items: string[]) =>
  readRss(`<?xml version="1.0"?><rss version="2.0"><channel><title>A Site</title>${items.map((item) => `<item>${item}</item>`).join("")}</channel></rss>`, SOURCE, NOW);
const item = (extra = "", { title = "News", link = "https://site.test/1", date = "Mon, 21 Dec 2026 20:00:00 -0500" } = {}) =>
  `<title>${title}</title><link>${link}</link><pubDate>${date}</pubDate>${extra}`;

describe("readRss", () => {
  it("reads a story", () => {
    const extra = "<description>What <![CDATA[<b>happened</b>]]></description><category>Manga</category><category><![CDATA[One Piece]]></category>";
    expect(read(item(extra, { title: " 86 " }))).toEqual([{
      href: "https://site.test/1", source: "A Site", title: "86", summary: "What happened", picture: null,
      at: Date.parse("2026-12-22T01:00:00Z"), topics: ["Manga", "One Piece"],
    }]);
  });

  it("leaves out stories without a title, a date or an address on the site", () => {
    expect(read(
      item("", { title: "" }),
      item("", { date: "soon" }),
      item("", { link: "javascript:alert(1)" }),
      item("", { link: "https://evil.test/1" }),
      item("", { link: "https://evilsite.test/1" }),
      item("", { link: "https://site.test@evil.test/1" }),
    )).toEqual([]);
  });

  it("leaves out ads", () => {
    expect(read(item("<category>News</category><category>Sponsored Post</category>"))).toEqual([]);
  });

  it("takes stories on a part of the site, over https", () => {
    expect(read(item("", { link: "http://www.site.test/a?b=1&amp;c=2" }))[0]?.href).toBe("https://www.site.test/a?b=1&c=2");
  });

  it("doesn't believe a date in the future", () => {
    expect(read(item("", { date: "Fri, 01 Jan 2100 00:00:00 GMT" }))[0]?.at).toBe(NOW);
  });

  it.each([
    ["an address in an attribute", '<media:thumbnail url="https://pics.test/ours/a.png"/>'],
    ["an address as text", "<media:thumbnail>https://pics.test/ours/a.png</media:thumbnail>"],
    ["an enclosure", '<enclosure url="https://pics.test/ours/a.png" length="9" type="image/png"/>'],
    ["a picture inside a video", '<media:content url="https://video.test/a" medium="video"><media:thumbnail url="https://pics.test/ours/a.png"/></media:content>'],
    ["a picture in the text", '<content:encoded><![CDATA[<img src="https://other.test/smile.png"><p><img class="x" src="https://pics.test/ours/a.png"></p>]]></content:encoded>'],
  ])("finds %s", (_, extra) => {
    expect(read(item(extra))[0]?.picture).toBe("https://pics.test/ours/a.png");
  });

  it("refuses pictures from anywhere else", () => {
    const from = (url: string) => read(item(`<media:thumbnail url="${url}"/>`))[0]?.picture;
    expect(from("https://evil.test/ours/a.png")).toBeNull();
    expect(from("https://pics.test/theirs/a.png")).toBeNull();
    expect(from("https://pics.test/ours/../theirs/a.png")).toBeNull();
    expect(from("data:image/svg+xml,x")).toBeNull();
    expect(from("https://pics.test:8080/ours/a.png")).toBeNull();
  });

  it("doesn't expand entities a feed makes up", () => {
    const xml = `<!DOCTYPE rss [<!ENTITY a "boom">]><rss><channel><item>${item("", { title: "&a;&a;" })}</item></channel></rss>`;
    expect(readRss(xml, SOURCE, NOW)[0]?.title).toBe("&a;&a;");
  });

  it("says when it isn't a feed", () => {
    expect(() => readRss("<html><body>Goodbye</body></html>", SOURCE, NOW)).toThrow("didn't answer with a feed");
    expect(read()).toEqual([]);
  });
});

describe("toText", () => {
  it.each([
    ["Create &amp;lsquo;Micro-Anime&amp;rsquo;", "Create ‘Micro-Anime’"],
    ["&lt;p&gt;One&lt;/p&gt;&lt;p&gt;<cite>Two</cite>, three&lt;/p&gt;", "One Two, three"],
    ["<script>alert(1)</script>Hi<style>p{}</style>", "Hi"],
    ["<figcaption>By someone</figcaption>Hi", "Hi"],
    ["I &lt;3 anime", "I <3 anime"],
    ["safe\u202egnp.exe\u0000", "safegnp.exe"],
  ])("%s", (html, text) => expect(toText(html)).toBe(text));
});
