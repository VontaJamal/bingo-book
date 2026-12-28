/** Something from Spotify or Apple Music, and the player for it that they let any site show. */
export interface Music {
  /** The one address that's kept for it, whatever was pasted. */
  url: string;
  /** What goes in the frame. */
  player: string;
  /** How tall their player is, so the page has room for it before it's there. */
  height: number;
  from: "Spotify" | "Apple Music";
}

/** Where the players come from. The page policy in next.config.ts lets in these and no others. */
export const PLAYERS = ["https://open.spotify.com", "https://embed.music.apple.com"];

const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;
const APPLE_ID = /^\d{1,15}$/;
const APPLE_PLAYLIST = /^pl\.[A-Za-z0-9-]{1,80}$/;

function fromSpotify(parts: string[]): Music | null {
  // Before the kind, there can be a language, or "embed" when it's from a player.
  const [kind = "", id = ""] = parts.slice(parts.findIndex((part) => part !== "embed" && !part.startsWith("intl-")));
  if (!["track", "album", "playlist", "artist"].includes(kind) || !SPOTIFY_ID.test(id)) return null;
  return { url: `https://open.spotify.com/${kind}/${id}`, player: `https://open.spotify.com/embed/${kind}/${id}`, height: kind === "track" ? 152 : 352, from: "Spotify" };
}

function fromApple([country = "", kind = "", ...rest]: string[], song: string | null): Music | null {
  const make = (kind: string, id: string): Music => {
    const path = `${country}/${kind}/${id}`;
    return { url: `https://music.apple.com/${path}`, player: `https://embed.music.apple.com/${path}?theme=dark`, height: kind === "song" ? 175 : 450, from: "Apple Music" };
  };
  const id = rest.at(-1) ?? "";
  if (!/^[a-z]{2}$/.test(country)) return null;
  // One song's address is its album's, with the song at the end.
  if (kind === "album" && song !== null) return APPLE_ID.test(song) ? make("song", song) : null;
  if (kind === "playlist") return APPLE_PLAYLIST.test(id) ? make(kind, id) : null;
  return (kind === "album" || kind === "song") && APPLE_ID.test(id) ? make(kind, id) : null;
}

/**
 * Reads a pasted link, or the whole code for a player, or null when it's nothing that can be played here.
 * The player's address is put together from the parts that were recognized, so nothing else that was pasted gets into the page.
 */
export function readMusic(pasted: string): Music | null {
  const found = /(?:https?:\/\/)?(?:open\.spotify|(?:embed\.|geo\.)?music\.apple)\.com\/[^\s"'<>]+/i.exec(pasted)?.[0];
  if (!found) return null;
  const address = /^https?:/i.test(found) ? found : `https://${found}`;
  if (!URL.canParse(address)) return null;
  const { hostname, pathname, searchParams } = new URL(address);
  const parts = pathname.split("/").filter(Boolean);
  return hostname === "open.spotify.com" ? fromSpotify(parts) : fromApple(parts, searchParams.get("i"));
}

/** Whether it's an address the way it's kept, and not just one that could be read. */
export const isMusic = (value: unknown): value is string => typeof value === "string" && readMusic(value)?.url === value;

/** What to do about a link that can't be played, in the words of someone who can fix it. */
export function whyNot(pasted: string): string {
  if (/\bspotify\.(link|app\.link)\//i.test(pasted)) return "That’s a short link. Open it, then copy the address of the page it takes you to.";
  if (/music\.apple\.com\/(\w\w\/)?library\//i.test(pasted)) return "That one is only in your own library. In Apple Music, share the playlist and copy that link.";
  return "That link won’t play here. Copy the link of a song, album or playlist on Spotify or Apple Music.";
}
