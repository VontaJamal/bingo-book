import type { Anime } from "./catalog";
import { isAddress } from "./saved-data";
import { MOST_EPISODES } from "./watching";

/** A show the way a club keeps it. */
export interface ClubShow extends Pick<Anime, "id" | "title" | "cover" | "color"> {
  /** Null when the catalog doesn't know. */
  episodes: number | null;
}

/** A club on the list of someone's clubs. */
export interface ClubCard {
  id: string;
  name: string;
  show: ClubShow;
  /** When they meet about it, as an ISO date. */
  meetsAt: string;
}

/** A club anyone can join. */
export interface OpenClub extends ClubCard {
  count: number;
  /** How many people it has room for. */
  most: number;
}

export interface Member {
  name: string;
  handle: string;
  /** Their profile only opens for themselves. */
  isPrivate: boolean;
  isMe: boolean;
  /** The one who runs the club. */
  isHost: boolean;
  hasTake: boolean;
  /** Their own, or everyone's once the meeting has started. */
  take: string | null;
  /** Like "Europe/Berlin", or null when it isn't known. */
  zone: string | null;
  /** They put the show in their rankings. */
  hasGrade: boolean;
  /** Where they put it, once whoever asks has graded it too. The places are the ones in lib/alike.ts. */
  place: number | null;
}

/** A show some of the club want to watch next. */
export interface Wish extends ClubShow {
  count: number;
  isMine: boolean;
}

export interface Round {
  id: string;
  show: ClubShow;
  meetsAt: string;
}

export interface ClubPage {
  id: string;
  name: string;
  invite: string;
  isPublic: boolean;
  days: number;
  most: number;
  /** Null until the meeting starts, except for the one who set it. Empty when there is none. */
  video: string | null;
  isHost: boolean;
  /** The show the page is about: the one they're on, or an earlier one. */
  round: Round;
  isLatest: boolean;
  /** The meeting has started, so everyone's takes are open. */
  isOpen: boolean;
  /** Whoever asks has graded the show, so everyone's grades are here. */
  hasGraded: boolean;
  members: Member[];
  /** The most wanted first. */
  wishes: Wish[];
  /** The other shows they've watched, newest first. */
  others: Round[];
}

/** A show the club is done with. */
export interface PastRound extends Round {
  /** How many of the club graded it. */
  graded: number;
  mine: number | null;
  /** The club's own grade. Null until whoever asks has graded it too. */
  all: number | null;
}

export type ClubRequest =
  | { do: "start"; name: string; show: ClubShow; meetsAt: string; days: number; isPublic: boolean; most: number; video: string; zone: string | null }
  | { do: "join"; invite: string; zone: string | null }
  | { do: "enter"; club: string; zone: string | null }
  | { do: "leave"; club: string }
  | { do: "remove"; club: string; handle: string }
  | { do: "plan"; club: string; meetsAt: string | null; isPublic: boolean; most: number; video: string }
  | { do: "wish"; club: string; show: ClubShow }
  | { do: "unwish"; club: string; anime: number }
  | { do: "pick"; club: string; show: ClubShow; meetsAt: string; days: number }
  | { do: "take"; club: string; round: string; text: string };

export const MOST_NAME = 40;
export const MOST_VIDEO = 300;
export const MOST_DAYS = 365;
export const MOST_TAKE = 1000;
export const MOST_MEMBERS = 50;
/** How many people a club has room for, unless the one who starts it says something else. */
export const USUAL_MEMBERS = 20;

export const clubHref = (id: string) => `/club/${id}`;
/** Everyone's grades for a show: the one they're on, or an earlier one. */
export const gradesHref = (id: string, round?: string) => `/club/${id}/grades${round ? `?round=${round}` : ""}`;
/** Everything the club has watched. */
export const historyHref = (id: string) => `/club/${id}/history`;
export const inviteHref = (invite: string) => `/club/join/${invite}`;

/** What club addresses are made of: nothing that looks alike, and far too many to guess. */
const KEY_LETTERS = "BCDFGHJKMNPQRSTVWXZ256789";
const KEY = /^[BCDFGHJKMNPQRSTVWXZ256789]{16}$/;
export const isKey = (value: unknown): value is string => typeof value === "string" && KEY.test(value);

export function newKey(): string {
  let key = "";
  // Bytes over 249 would make the first letters more likely than the rest.
  while (key.length < 16) {
    for (const byte of crypto.getRandomValues(new Uint8Array(24))) if (byte < 250 && key.length < 16) key += KEY_LETTERS[byte % 25];
  }
  return key;
}

/** Where signing in may send someone back to: only a club, never another site. */
export const readReturn = (to: unknown): string | null =>
  typeof to === "string" && (to === "/club" || isKey(/^\/club\/(?:join\/)?(\w+)$/.exec(to)?.[1])) ? to : null;

/** Control characters, and the ones that turn the text around it back to front. A take can have more than one line. */
const HIDDEN = /[\u202A-\u202E\u2066-\u2069]|(?!\n)\p{Cc}/gu;

function readText(value: unknown, most: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\r\n?/g, "\n").replace(HIDDEN, "").trim();
  return text.length <= most ? text : null;
}
const readLine = (value: unknown, most: number) => readText(typeof value === "string" ? value.replace(/\s+/g, " ") : value, most);

const isId = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0 && (value as number) <= 2_147_483_647;

/** Only what a club keeps, and only pictures the site may load. */
function readShow(value: unknown): ClubShow | null {
  if (typeof value !== "object" || value === null) return null;
  const { id, cover, color, episodes, title: typed } = value as Record<string, unknown>;
  const title = readLine(typed, 300);
  if (!isId(id) || !title || !isAddress(cover)) return null;
  return {
    id,
    title,
    cover,
    color: typeof color === "string" && /^#[\da-f]{6}$/i.test(color) ? color : null,
    episodes: isId(episodes) && episodes <= MOST_EPISODES ? episodes : null,
  };
}

/** The link to a video call: a whole address, or empty for none. People leave out the start of it, so that's filled in. Null for anything else. */
export function readVideo(value: unknown): string | null {
  const typed = readText(value, MOST_VIDEO);
  if (typed === "" || typed === null) return typed;
  const address = /^[a-z][a-z\d+.-]*:/i.test(typed) ? typed : `https://${typed}`;
  if (/\s/.test(address) || !URL.canParse(address)) return null;
  const { protocol, hostname, username, password, href } = new URL(address);
  return protocol === "https:" && hostname.includes(".") && !username && !password && href.length <= MOST_VIDEO ? href : null;
}

/** A time zone the way browsers name them, or null for anything else. */
export function readZone(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 64 || !/^[A-Za-z]/.test(value)) return null;
  try {
    return new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

const YEAR_MS = 366 * 86_400_000;

/** A meeting is still to come, and not years away. */
function readMeeting(value: unknown, now: number): string | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const at = Date.parse(value);
  return at > now && at < now + YEAR_MS ? new Date(at).toISOString() : null;
}

/** Reads what a browser sent, or null when it isn't something the pages would send. */
export function readRequest(value: unknown, now = Date.now()): ClubRequest | null {
  if (typeof value !== "object" || value === null) return null;
  const body = value as Record<string, unknown>;
  const zone = readZone(body.zone);
  if (body.do === "join") return isKey(body.invite) ? { do: "join", invite: body.invite, zone } : null;

  const show = readShow(body.show);
  const meetsAt = readMeeting(body.meetsAt, now);
  const days = isId(body.days) && body.days <= MOST_DAYS ? body.days : null;
  const { isPublic } = body;
  const most = isId(body.most) && body.most > 1 && body.most <= MOST_MEMBERS ? body.most : null;
  const video = readVideo(body.video);
  if (body.do === "start") {
    const name = readLine(body.name, MOST_NAME);
    return name && show && meetsAt && days && most && typeof isPublic === "boolean" && video !== null ? { do: "start", name, show, meetsAt, days, isPublic, most, video, zone } : null;
  }

  const { club } = body;
  if (!isKey(club)) return null;
  switch (body.do) {
    case "enter": return { do: "enter", club, zone };
    case "leave": return { do: "leave", club };
    case "remove": return typeof body.handle === "string" && body.handle.length <= 60 ? { do: "remove", club, handle: body.handle } : null;
    case "plan": return (meetsAt || body.meetsAt === null) && most && typeof isPublic === "boolean" && video !== null ? { do: "plan", club, meetsAt, isPublic, most, video } : null;
    case "wish": return show && { do: "wish", club, show };
    case "unwish": return isId(body.anime) ? { do: "unwish", club, anime: body.anime } : null;
    case "pick": return show && meetsAt && days ? { do: "pick", club, show, meetsAt, days } : null;
    case "take": {
      const text = readText(body.text, MOST_TAKE);
      return isKey(body.round) && text !== null ? { do: "take", club, round: body.round, text } : null;
    }
    default: return null;
  }
}

const DAY_MS = 86_400_000;

/** How much there is to watch each day to be done in time, or null when that isn't known or it's too late. */
export function sayPace(episodes: number | null, watched: number, meetsAt: Date, now = new Date()): string | null {
  const left = (episodes ?? 0) - watched;
  const ms = meetsAt.getTime() - now.getTime();
  if (episodes === 1 || left <= 0 || ms <= 0) return null;
  const count = `${left} episode${left === 1 ? "" : "s"} ${watched > 0 ? "left" : "to watch"}`;
  const days = Math.max(1, Math.floor(ms / DAY_MS));
  return days === 1 || left === 1 ? count : `${count}, ${Math.ceil(left / days)} a day`;
}

/** So many days from today at a time like "20:00", where someone is. */
export function meetingIn(days: number, time: string, now = new Date()): Date {
  const [hours = 20, minutes = 0] = time.split(":").map(Number);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hours, minutes);
}

const two = (n: number) => `${n}`.padStart(2, "0");
/** For a time box: "20:00". */
export const toTime = (date: Date): string => `${two(date.getHours())}:${two(date.getMinutes())}`;
/** For a date and time box, which wants the time where someone is: "2027-01-03T20:00". */
export const toBox = (date: Date): string => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${toTime(date)}`;

/** "2 weeks", "10 days" or "1 day". */
export function sayLength(days: number): string {
  const [count, unit] = days % 7 === 0 ? [days / 7, "week"] : [days, "day"];
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}

/** A time zone by the name people use for it: "ET" or "Germany Time". Without a `zone` it's the one where someone is. */
export const sayZone = (at: Date, zone?: string): string =>
  new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortGeneric" }).formatToParts(at).find(({ type }) => type === "timeZoneName")?.value ?? "";

const sayTime = (at: Date, zone?: string) => at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: zone });

/** "Sunday, January 3 at 8:00 PM ET", always with the time zone. */
export const sayMeeting = (at: Date, zone?: string): string =>
  `${at.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: zone })} at ${sayTime(at, zone)} ${sayZone(at, zone)}`;

/** What time that is for someone else: "Monday 2:00 AM Germany Time". Null when their clock says the same as the one here. */
export function sayElsewhere(at: Date, theirs: string, mine?: string): string | null {
  const clock = (zone?: string) => at.toLocaleString("en-US", { timeZone: zone });
  if (clock(theirs) === clock(mine)) return null;
  return `${at.toLocaleDateString("en-US", { weekday: "long", timeZone: theirs })} ${sayTime(at, theirs)} ${sayZone(at, theirs)}`;
}

/** The club's grade for a show: the average of everyone's. A place on Mt. Rushmore counts as an S+. Null without any. */
export function clubPlace(places: number[]): number | null {
  return places.length === 0 ? null : Math.round(places.reduce((sum, place) => sum + Math.max(place, 1), 0) / places.length);
}
