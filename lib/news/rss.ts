import { decodeHTML } from "entities";
import { XMLParser } from "fast-xml-parser";
import type { Source } from "./sources";
import type { Story } from "./story";

/** What's in a tag: its text, or an object when it has attributes or other tags inside. */
type Value = string | { [key: string]: Value | Value[] | undefined };
type Item = Record<string, Value[] | undefined>;

const LONGEST = { title: 220, summary: 240, topic: 80, html: 20_000 };
const MOST_TOPICS = 30;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@",
  // Numbers stay text, so a show called "86" keeps its name.
  parseTagValue: false,
  // Entities that a feed makes up itself can blow up to gigabytes. `toText` decodes the normal ones.
  processEntities: false,
  // A space can be all that keeps two words apart.
  trimValues: false,
  isArray: (_, path) => /^rss\.channel\.item(\.[^.]+)?$/.test(String(path)),
});

/** A tag's text, up to a length that's quick to clean. */
function raw(value: Value | undefined): string {
  const text = typeof value === "object" ? value["#text"] : value;
  return typeof text === "string" ? text.slice(0, LONGEST.html) : "";
}

/** Cuts at the end of a word. */
const shorten = (text: string, most: number): string =>
  text.length <= most ? text : `${text.slice(0, most).replace(/\s+\S*$/, "").replace(/[\s,;:.–—-]+$/, "")}…`;

/**
 * Plain words from what may be HTML. The page only shows this as text, so nothing left in it
 * can run. Feeds escape their HTML once more, so entities are decoded before and after.
 */
export function toText(html: string): string {
  const text = decodeHTML(html)
    .replace(/<(script|style|figcaption)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<\/?[a-z!][^>]*>/gi, (tag) => (/^<\/?(?:a|b|i|em|strong|cite|span|u|sup|sub)\b/i.test(tag) ? "" : " "));
  // Unseen characters go too. Some of them can turn the text around them backwards.
  return decodeHTML(text).replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, " ").replace(/\p{Cf}/gu, "").replace(/\s+/g, " ").trim();
}

function toUrl(address: string): URL | null {
  const url = URL.parse(decodeHTML(address.trim()));
  if (!url || url.username || url.password || url.port) return null;
  if (url.protocol === "http:") url.protocol = "https:";
  return url.protocol === "https:" ? url : null;
}

/** A story's address, when it's on the site it should be on. */
function toHref(address: string, site: string): string | null {
  const url = toUrl(address);
  return url && (url.hostname === site || url.hostname.endsWith(`.${site}`)) ? url.href : null;
}

function toPicture(address: string, places: Source["pictures"]): string | null {
  const url = toUrl(address);
  return url && places.some(({ host, folder = "/" }) => url.hostname === host && url.pathname.startsWith(folder)) ? url.href : null;
}

/** Every address a feed gives for an item's picture, in its own tags first and then in its text. */
function picturesIn(item: Item): string[] {
  const addressOf = (value: Value): string[] => {
    if (typeof value === "string") return [value];
    const isOther = /video|audio/.test(`${raw(value["@medium"] as Value)} ${raw(value["@type"] as Value)}`);
    const inside = [value["media:thumbnail"] ?? []].flat();
    return [...(isOther ? [] : [raw(value["@url"] as Value), raw(value)]), ...inside.flatMap(addressOf)];
  };
  const tagged = ["media:thumbnail", "media:content", "enclosure"].flatMap((tag) => (item[tag] ?? []).flatMap(addressOf));
  const inText = ["content:encoded", "description"].flatMap((tag) =>
    [...decodeHTML(raw(item[tag]?.[0])).matchAll(/<img\s[^>]*?\bsrc=["']([^"']+)["']/gi)].map(([, src]) => src ?? ""),
  );
  return [...tagged, ...inText].filter(Boolean);
}

/** The stories in a feed. Throws when it isn't one. */
export function readRss(xml: string, source: Source, now: number): Story[] {
  const feed = parser.parse(xml) as { rss?: { channel?: { item?: Item[] } } };
  if (!feed.rss?.channel) throw new Error(`${source.name} didn't answer with a feed`);

  return (feed.rss.channel.item ?? []).flatMap((item) => {
    const title = shorten(toText(raw(item.title?.[0])), LONGEST.title);
    const href = toHref(raw(item.link?.[0]), source.site);
    const at = Date.parse(raw(item.pubDate?.[0]));
    const topics = (item.category ?? []).slice(0, MOST_TOPICS).map((topic) => toText(raw(topic)).slice(0, LONGEST.topic)).filter(Boolean);
    const isAd = topics.some((topic) => /^(?:sponsored|advert)/i.test(topic));
    if (!title || !href || Number.isNaN(at) || isAd) return [];
    return {
      href,
      source: source.name,
      title,
      summary: shorten(toText(raw(item.description?.[0])), LONGEST.summary) || null,
      picture: picturesIn(item).map((address) => toPicture(address, source.pictures)).find((url) => url !== null) ?? null,
      at: Math.min(at, now), // a clock that's ahead can't keep a story on top
      topics,
    };
  });
}
