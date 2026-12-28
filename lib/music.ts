/** Something from a music service, and the player for it that the service lets any site show. */
export interface Music {
  /** The one address that's kept for it, whatever was pasted. */
  url: string;
  from: string;
  /** What goes in the frame. Null when it can only be opened on the service's own site. */
  player: string | null;
  /** How tall the player is, so the page has room for it before it's there. "video" is as tall as a video of its width. */
  height: number | "video";
}

const AMAZON = ["com", "co.uk", "de", "co.jp", "es", "fr", "it", "in", "com.au", "ca", "com.mx", "com.br"].map((end) => `music.amazon.${end}`);

/** Where the players come from. The page policy in next.config.ts lets in these and no others. */
export const PLAYERS = [
  "open.spotify.com", "embed.music.apple.com", "www.youtube-nocookie.com", "w.soundcloud.com", "embed.tidal.com", "widget.deezer.com",
  "audiomack.com", "player-widget.mixcloud.com", "bandcamp.com", ...AMAZON,
].map((host) => `https://${host}`);

const NUMBER = /^\d{1,15}$/;
/** One part of an address with a name in it. Letters from other alphabets arrive as %E3 and so on. */
const NAME = /^(?:[\w.~-]|%[0-9a-f]{2}){1,300}$/i;

/** The kind of thing it is and what comes right after it, wherever that is in the address. The last one counts: a song comes after its album. */
function pick(parts: string[], kinds: string[], id: RegExp): [kind: string, id: string] | null {
  const at = parts.findLastIndex((part, i) => kinds.includes(part) && id.test(parts[i + 1] ?? ""));
  return at < 0 ? null : [parts[at] as string, parts[at + 1] as string];
}

type Reader = (parts: string[], address: URL) => Music | null;

const spotify: Reader = (parts) => {
  const [kind, id] = pick(parts, ["track", "album", "playlist", "artist"], /^[A-Za-z0-9]{22}$/) ?? [];
  return kind ? { url: `https://open.spotify.com/${kind}/${id}`, from: "Spotify", player: `https://open.spotify.com/embed/${kind}/${id}`, height: kind === "track" ? 152 : 352 } : null;
};

const apple: Reader = ([country = "", kind = "", ...rest], { searchParams }) => {
  const make = (kind: string, id: string): Music => {
    const path = `${country}/${kind}/${id}`;
    return { url: `https://music.apple.com/${path}`, from: "Apple Music", player: `https://embed.music.apple.com/${path}?theme=dark`, height: kind === "song" ? 175 : 450 };
  };
  const id = rest.at(-1) ?? "";
  const song = searchParams.get("i");
  if (!/^[a-z]{2}$/.test(country)) return null;
  // One song's address is its album's, with the song at the end.
  if (kind === "album" && song !== null) return NUMBER.test(song) ? make("song", song) : null;
  if (kind === "playlist") return /^pl\.[A-Za-z0-9-]{1,80}$/.test(id) ? make(kind, id) : null;
  return (kind === "album" || kind === "song") && NUMBER.test(id) ? make(kind, id) : null;
};

const youTube: Reader = (parts, { hostname, searchParams }) => {
  const [first = "", second = ""] = parts;
  const video = hostname === "youtu.be" ? first : ["embed", "shorts", "live"].includes(first) ? second : first === "watch" ? searchParams.get("v") : null;
  if (video && /^[\w-]{11}$/.test(video)) {
    return { url: `https://www.youtube.com/watch?v=${video}`, from: "YouTube", player: `https://www.youtube-nocookie.com/embed/${video}`, height: "video" };
  }
  // Their own lists and albums. The ones YouTube makes up for whoever is watching don't work for anyone else.
  const list = searchParams.get("list") ?? "";
  if (!/^(?:PL|OLAK5uy_|RDCLAK5uy_)[\w-]{10,60}$/.test(list)) return null;
  return { url: `https://www.youtube.com/playlist?list=${list}`, from: "YouTube", player: `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`, height: "video" };
};

const soundCloud: Reader = (parts, { hostname, searchParams }) => {
  // Their small player is white, and on a phone it has no room for the song's name. The one with the big picture does.
  const make = (url: string, isList: boolean): Music => ({ url, from: "SoundCloud", player: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&visual=true`, height: isList ? 450 : 300 });
  if (hostname === "w.soundcloud.com" || hostname === "api.soundcloud.com") {
    // The code for a player has a number instead of a name: ".../tracks/293" or ".../tracks/soundcloud:tracks:293".
    const [, kind, id] = /^https:\/\/api\.soundcloud\.com\/(tracks|playlists)\/(?:soundcloud(?::|%3A)\w+(?::|%3A))?(\d{1,15})\/?$/i.exec(hostname === "w.soundcloud.com" ? (searchParams.get("url") ?? "") : `https://${hostname}/${parts.join("/")}`) ?? [];
    return kind ? make(`https://api.soundcloud.com/${kind}/${id}`, kind === "playlists") : null;
  }
  const [who = "", what, set, more] = parts;
  if (more || !parts.every((part) => /^[\w-]{1,300}$/.test(part)) || ["", "discover", "search", "stream", "you", "upload", "charts", "pages", "settings", "messages", "notifications", "terms-of-use"].includes(who)) return null;
  if (!what) return make(`https://soundcloud.com/${who}`, true);
  if (what === "sets") return set ? make(`https://soundcloud.com/${who}/sets/${set}`, true) : null;
  return set || ["tracks", "albums", "reposts", "likes", "followers", "following", "popular-tracks"].includes(what) ? null : make(`https://soundcloud.com/${who}/${what}`, false);
};

const tidal: Reader = (parts) => {
  const [kinds, id] = pick(parts, ["track", "album", "tracks", "albums"], NUMBER) ?? pick(parts, ["playlist", "playlists"], /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/) ?? [];
  const kind = kinds?.replace(/s$/, "");
  return kind ? { url: `https://tidal.com/${kind}/${id}`, from: "TIDAL", player: `https://embed.tidal.com/${kind}s/${id}`, height: kind === "track" ? 120 : 400 } : null;
};

const deezer: Reader = (parts) => {
  const [kind, id] = pick(parts, ["track", "album", "playlist"], NUMBER) ?? [];
  return kind ? { url: `https://www.deezer.com/${kind}/${id}`, from: "Deezer", player: `https://widget.deezer.com/widget/dark/${kind}/${id}`, height: kind === "track" ? 150 : 300 } : null;
};

const amazon: Reader = (parts, { hostname, searchParams }) => {
  // On a phone, a lower player for a song cuts off its play button.
  const make = (kind: string, id: string): Music => ({ url: `https://${hostname}/${kind}/${id}`, from: "Amazon Music", player: `https://${hostname}/embed/${id}`, height: 352 });
  const id = /^B[0-9A-Z]{9}$/;
  const song = searchParams.get("trackAsin");
  if (song && id.test(song)) return make("tracks", song);
  const found = pick(parts, ["tracks", "albums", "playlists"], id);
  if (found) return make(...found);
  // Their player doesn't take the lists people make themselves.
  const [kind, list] = pick(parts, ["user-playlists"], /^[0-9a-z]{20,60}$/) ?? [];
  return kind ? { url: `https://${hostname}/${kind}/${list}`, from: "Amazon Music", player: null, height: 0 } : null;
};

const audiomack: Reader = (parts) => {
  const kinds = ["song", "album", "playlist"];
  const [first = "", second = "", name = "", more] = parts[0] === "embed" ? parts.slice(1) : parts;
  // The kind comes first in the code for a player, and second in a link.
  const [who, kind] = kinds.includes(first) ? [second, first] : [first, second];
  if (more || !kinds.includes(kind) || !NAME.test(who) || !NAME.test(name)) return null;
  return { url: `https://audiomack.com/${who}/${kind}/${name}`, from: "Audiomack", player: `https://audiomack.com/embed/${kind}/${who}/${name}`, height: kind === "song" ? 252 : 400 };
};

const mixcloud: Reader = (parts, { hostname, searchParams }) => {
  const [who = "", name = "", more] = hostname === "www.mixcloud.com" || hostname === "mixcloud.com" ? parts : new URL(searchParams.get("feed") ?? "/", "https://www.mixcloud.com").pathname.split("/").filter(Boolean);
  if (more || !NAME.test(who) || !NAME.test(name) || ["discover", "genres", "live", "search", "developers", "oembed", "widget"].includes(who)) return null;
  return { url: `https://www.mixcloud.com/${who}/${name}/`, from: "Mixcloud", player: `https://player-widget.mixcloud.com/widget/iframe/?feed=${encodeURIComponent(`/${who}/${name}/`)}`, height: 120 };
};

const bandcamp: Reader = (parts, { hostname }) => {
  if (hostname === "bandcamp.com") {
    if (parts[0] !== "EmbeddedPlayer") return null;
    const has = (kind: string) => parts.map((part) => new RegExp(`^${kind}=\\d{1,15}$`).exec(part)?.[0]).find(Boolean);
    const [track, album] = [has("track"), has("album")];
    const what = track ?? album;
    // The number is only in the player's address, so that's what is kept.
    return what ? { url: `https://bandcamp.com/EmbeddedPlayer/${what}`, from: "Bandcamp", player: `https://bandcamp.com/EmbeddedPlayer/${what}/size=large/bgcol=1d1d22/linkcol=ffffff/artwork=small/${track ? "tracklist=false/" : ""}transparent=true/`, height: track ? 120 : 350 } : null;
  }
  // Every artist has an address of their own, and only their page says the number. See lib/server/music.ts.
  const [kind = "", name = "", more] = parts;
  return !more && (kind === "track" || kind === "album") && NAME.test(name) ? { url: `https://${hostname}/${kind}/${name}`, from: "Bandcamp", player: null, height: 0 } : null;
};

/** Services whose players other sites can't show, so it's a link. */
const pandora: Reader = (parts) =>
  parts.length >= 2 && parts.length <= 6 && ["artist", "playlist", "station"].includes(parts[0] ?? "") && parts.every((part) => NAME.test(part)) ? { url: `https://www.pandora.com/${parts.join("/")}`, from: "Pandora", player: null, height: 0 } : null;
const qobuz: Reader = (parts) => {
  const [kind, id] = pick(parts, ["track", "album", "playlist"], /^[a-z0-9]{1,20}$/) ?? [];
  return kind ? { url: `https://open.qobuz.com/${kind}/${id}`, from: "Qobuz", player: null, height: 0 } : null;
};

const READERS = new Map<string, Reader>([
  ["open.spotify.com", spotify],
  ...["music", "geo.music", "embed.music"].map((name) => [`${name}.apple.com`, apple] as const),
  ...["youtu.be", "youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "www.youtube-nocookie.com"].map((host) => [host, youTube] as const),
  ...["", "www.", "m.", "w.", "api."].map((start) => [`${start}soundcloud.com`, soundCloud] as const),
  ...["", "www.", "listen.", "embed."].map((start) => [`${start}tidal.com`, tidal] as const),
  ...["", "www.", "widget."].map((start) => [`${start}deezer.com`, deezer] as const),
  ...AMAZON.map((host) => [host, amazon] as const),
  ...["", "www."].map((start) => [`${start}audiomack.com`, audiomack] as const),
  ...["", "www.", "m.", "player-widget."].map((start) => [`${start}mixcloud.com`, mixcloud] as const),
  ["bandcamp.com", bandcamp],
  ...["", "www."].map((start) => [`${start}pandora.com`, pandora] as const),
  ...["open.", "play."].map((start) => [`${start}qobuz.com`, qobuz] as const),
]);

/** What phones share instead of the real address. Only the service knows where they lead. */
const SHORT = ["spotify.link", "spotify.app.link", "on.soundcloud.com", "link.deezer.com"];
const isBandcamp = (hostname: string) => /^(?!www\.)[a-z0-9][a-z0-9-]{0,62}\.bandcamp\.com$/.test(hostname);

/** Every address in a text, or in the code for a player. */
function* addressesIn(text: string): Generator<URL> {
  for (const [found] of text.matchAll(/(?:https?:\/\/)?(?:[a-z0-9-]{1,63}\.){1,4}[a-z]{2,10}\/[^\s"'<>\\]{1,1000}/gi)) {
    const address = (/^https?:/i.test(found) ? found : `https://${found}`).replaceAll("&amp;", "&").replace(/[).,!]+$/, "");
    if (URL.canParse(address)) yield new URL(address);
  }
}

/**
 * Finds the first link to something from a service above, in a pasted link, a whole message or the code for a player. Null when there's none.
 * The addresses are put together from the parts that were recognized, so nothing else that was pasted gets into the page.
 */
export function readMusic(pasted: string): Music | null {
  for (const address of addressesIn(pasted)) {
    const reader = isBandcamp(address.hostname) ? bandcamp : READERS.get(address.hostname);
    const music = reader?.(address.pathname.split("/").filter(Boolean), address);
    if (music) return music;
  }
  return null;
}

/** The address the server has to look at to know what can be played, or null when the link says it all. */
export function toLookUp(pasted: string): string | null {
  for (const { hostname, pathname, search } of addressesIn(pasted)) {
    if (SHORT.includes(hostname)) return `https://${hostname}${pathname}${search}`;
    if (isBandcamp(hostname) && readMusic(`https://${hostname}${pathname}`)) return `https://${hostname}${pathname}`;
  }
  return null;
}

/** Whether it's an address the way it's kept, and not just one that could be read. */
export const isMusic = (value: unknown): value is string => typeof value === "string" && value.length <= 1000 && readMusic(value)?.url === value;

/** What to do about a link that can't be used, in the words of someone who can fix it. */
export function whyNot(pasted: string): string {
  if (toLookUp(pasted)) return "That short link didn’t open. Open it yourself, then copy the address of the page it takes you to.";
  if (/music\.apple\.com\/(\w\w\/)?library\//i.test(pasted)) return "That one is only in your own library. In Apple Music, share the playlist and copy that link.";
  return "That link won’t work here. Copy the link of a song, album or playlist from a music service, like Spotify, YouTube or SoundCloud.";
}
