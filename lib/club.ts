import type { Anime } from "./catalog";
import { isWhy, type Reported, type Why } from "./report";
import type { Person } from "./village";

/** A show the way a club keeps it. */
export interface ClubShow extends Pick<Anime, "id" | "title" | "cover" | "color"> {
  /** A manga, from a manga club. Then its episodes are chapters. */
  isManga: boolean;
  /** How many the club watches or reads. Null when the catalog doesn't know. */
  episodes: number | null;
  /** The last chapter the club reads. Null for all of it, and for every anime. */
  upTo: number | null;
  /** Every season of the show. Its id is the first one's then, which is the show's own entry in the rankings. */
  isWhole: boolean;
  /** What it's called with the season or the chapters: "One-Punch Man, Season 1" or "Berserk, up to chapter 20". The same as the title when there's nothing to add. */
  says: string;
}

/** A club on the list of someone's clubs. */
export interface ClubCard {
  id: string;
  name: string;
  show: ClubShow;
  /** The day to be done with it, as an ISO date. */
  endsAt: string;
  /** Whoever asks runs it. */
  isHost: boolean;
  /** How many people wait for a yes. Only for the one who runs the club. */
  asks: number;
}

/** A club on the page with all of them. */
export interface ClubStatus extends ClubCard {
  /** How many people are in it. Their names are on the club's own page. */
  members: number;
  /** How many of them graded the show. */
  graded: number;
}

/** A public club, for someone who may want to join it. Who's in it stays in the club. */
export interface PublicClub {
  id: string;
  name: string;
  show: ClubShow;
  endsAt: string;
  members: number;
  /** How many people fit. */
  most: number;
  /** Whoever looks has asked to join. */
  hasAsked: boolean;
}

/** Someone who wants in, for the one who runs the club. */
export interface Asker {
  name: string;
  /** Only to say who's meant. */
  handle: string;
  /** Their Mt. Rushmore, when their profile is open to anyone. Null when it's private, and for everyone under 18. */
  four: Person["four"] | null;
  /** They're friends, both under 18, so whoever looks can open their profile. */
  isFriend: boolean;
}

export interface Member extends Asker {
  isMe: boolean;
  /** The one who runs the club. */
  isHost: boolean;
  hasTake: boolean;
  /** Their own, or everyone's once whoever asks has graded the show too. */
  take: string | null;
  /** The one who runs the club took down what they wrote. Only they get to know. */
  isTakenDown: boolean;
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
  startedAt: string;
  endsAt: string;
}

export interface ClubPage {
  id: string;
  name: string;
  isManga: boolean;
  /** The link to ask with, until it runs out. Only for the one who runs the club. */
  invite: { key: string; endsAt: string } | null;
  asks: Asker[];
  days: number;
  /** How many people fit in a public club. Null while it's private. */
  most: number | null;
  /** It's public, or it was. Nobody under 18 can join it. */
  isGrown: boolean;
  isPicking: boolean;
  isHost: boolean;
  /** The show the page is about: the one they're on, or an earlier one. */
  round: Round;
  isLatest: boolean;
  /** The day to be done with it is over. */
  isOver: boolean;
  /** Takes are here without a grade, because the one who runs the club is checking them. */
  isChecking: boolean;
  /** Whoever asks has graded the show, so everyone's grades and takes are here. */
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

/** A club someone was in, on the page with all of them. */
export interface PastCard {
  id: string;
  name: string;
  /** The last one they had there. */
  show: ClubShow;
  /** How many shows it had while they were in it. */
  count: number;
  /** When it was over for them. */
  at: string;
  /** The whole club is over, and they were in it until then. Otherwise they left, or were taken out. */
  hasEnded: boolean;
}

/** A show from a club someone was in. */
export interface PastShow {
  id: string;
  show: ClubShow;
  mine: number | null;
  /** The club's own grade. Null until they've graded it too, and after leaving. */
  all: number | null;
  /** What was written about it: their own, and everyone's when the club has ended and they've graded the show. */
  takes: { name: string; isMe: boolean; place: number | null; text: string }[];
}
export interface PastClub { id: string; name: string; at: string; hasEnded: boolean; shows: PastShow[] }

/** What a club calls what it does. */
export const CLUB_WORDS = {
  anime: { club: "anime club", one: "show", many: "shows", do: "watch", doing: "watching", done: "watched", part: "episode" },
  manga: { club: "manga club", one: "manga", many: "manga", do: "read", doing: "reading", done: "read", part: "chapter" },
} as const;
export const wordsFor = (isManga: boolean) => CLUB_WORDS[isManga ? "manga" : "anime"];

/** "Berserk, up to chapter 20", or only the title for all of it. */
export const sayChapters = (title: string, upTo: number | null): string => (upTo === null ? title : `${title}, up to chapter ${upTo}`);

/** `most` is how many people fit in a public club, and null makes it private. Shows only go by their catalog id, so the server looks up what they're called and nobody can write something there. */
export type ClubRequest =
  | { do: "start"; name: string; isManga: boolean; show: number; isWhole: boolean; upTo: number | null; endsAt: string; days: number; most: number | null }
  | { do: "ask"; invite: string }
  /** Without an invite, which only works for a public club. */
  | { do: "ask publicly"; club: string }
  | { do: "answer"; club: string; handle: string; isYes: boolean }
  | { do: "invite" | "leave" | "end" | "forget"; club: string }
  | { do: "remove"; club: string; handle: string }
  | { do: "edit"; club: string; name?: string; endsAt?: string; most?: number | null }
  | { do: "picking"; club: string; isOn: boolean }
  | { do: "wish" | "unwish"; club: string; show: number }
  | { do: "swap"; club: string; show: number; isWhole: boolean; upTo: number | null }
  | { do: "pick"; club: string; show: number; isWhole: boolean; upTo: number | null; endsAt: string; days: number }
  | { do: "take"; club: string; round: string; text: string }
  | { do: "take down"; club: string; round: string; handle: string }
  | { do: "report"; club: string; why: Why; what: Reported };

/** How long the names people type can be: a club's, and their own. */
export const MOST_NAME = 40;
export const MOST_DAYS = 365;
export const MOST_TAKE = 5000;
export const MOST_CHAPTERS = 9999;
/** Where a new manga club stops, unless they say something else, and how much further each next part goes. */
export const FIRST_CHAPTERS = 20;
/** Nobody has to think about this one. It keeps a club from becoming a crowd. */
export const MOST_MEMBERS = 50;
/** How many people fit in a public club, until the one who runs it says something else. */
export const FIRST_MOST = 20;
export const LEAST_MOST = 2;
/** How long an invite link works. */
export const INVITE_DAYS = 7;

export const clubHref = (id: string) => `/club/${id}`;
/** Everyone's grades for a show: the one they're on, or an earlier one. */
export const gradesHref = (id: string, round?: string) => `/club/${id}/grades${round ? `?round=${round}` : ""}`;
/** Everything the club has watched. */
export const historyHref = (id: string) => `/club/${id}/history`;
/** What a club someone was in had. */
export const pastHref = (id: string) => `/club/past/${id}`;
/** Every public club, or the ones that fit what someone typed. */
export const findHref = (typed = "", page = 1) => {
  const query = new URLSearchParams({ ...(typed && { q: typed }), ...(page > 1 && { page: `${page}` }) }).toString();
  return `/club/find${query && `?${query}`}`;
};
/** What a public club says to someone who isn't in it. */
export const publicHref = (id: string) => `/club/public/${id}`;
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
  typeof to === "string" && (to === "/club" || to === "/club/new" || to === "/club/find" || isKey(/^\/club\/(?:(?:join|public)\/)?(\w+)$/.exec(to)?.[1])) ? to : null;

/** Control characters, and the ones that turn the text around it back to front. A take can have more than one line. */
const HIDDEN = /[\u202A-\u202E\u2066-\u2069]|(?!\n)\p{Cc}/gu;

function readTake(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\r\n?/g, "\n").replace(HIDDEN, "").trim();
  return text.length <= MOST_TAKE ? text : null;
}

/** One line. What's in it is checked against lib/words.ts later, so they hear what to change. */
function readName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.replace(HIDDEN, "").replace(/\s+/g, " ").trim();
  return name !== "" && name.length <= MOST_NAME ? name : null;
}

const isId = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0 && (value as number) <= 2_147_483_647;

/** Room in a public club, null for a private one, or undefined when it can't be right. */
function readMost(value: unknown): number | null | undefined {
  if (value === null || value === undefined) return null;
  return isId(value) && value >= LEAST_MOST && value <= MOST_MEMBERS ? value : undefined;
}

const YEAR_MS = 366 * 86_400_000;

/** The day to be done is still to come, and not years away. */
function readEnd(value: unknown, now: number): string | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const at = Date.parse(value);
  return at > now && at < now + YEAR_MS ? new Date(at).toISOString() : null;
}

const readHandle = (value: unknown): string | null => (typeof value === "string" && value !== "" && value.length <= 60 ? value : null);

function readReported(value: unknown): Reported | null {
  const { kind, round, handle: sent } = (value ?? {}) as Record<string, unknown>;
  if (kind === "club") return { kind };
  const handle = readHandle(sent);
  if (!handle) return null;
  return kind === "person" ? { kind, handle } : kind === "take" && isKey(round) ? { kind, round, handle } : null;
}

/** Reads what a browser sent, or null when it isn't something the pages would send. */
export function readRequest(value: unknown, now = Date.now()): ClubRequest | null {
  if (typeof value !== "object" || value === null) return null;
  const body = value as Record<string, unknown>;
  if (body.do === "ask") return isKey(body.invite) ? { do: "ask", invite: body.invite } : null;

  const show = isId(body.show) ? body.show : null;
  const isWhole = body.isWhole === true;
  const upTo = isId(body.upTo) && body.upTo <= MOST_CHAPTERS ? body.upTo : null;
  // Without this check, a number that can't be right would turn into all of it.
  if (body.upTo !== undefined && body.upTo !== null && upTo === null) return null;
  const endsAt = readEnd(body.endsAt, now);
  const most = readMost(body.most);
  if (most === undefined) return null;
  const days = isId(body.days) && body.days <= MOST_DAYS ? body.days : null;
  if (body.do === "start") {
    const name = readName(body.name);
    return name && show && endsAt && days ? { do: "start", name, isManga: body.isManga === true, show, isWhole, upTo, endsAt, days, most } : null;
  }

  const { club } = body;
  if (!isKey(club)) return null;
  const handle = readHandle(body.handle);
  switch (body.do) {
    case "ask publicly": case "invite": case "leave": case "end": case "forget": return { do: body.do, club };
    case "answer": return handle && typeof body.isYes === "boolean" ? { do: "answer", club, handle, isYes: body.isYes } : null;
    case "remove": return handle ? { do: "remove", club, handle } : null;
    case "edit": {
      const name = readName(body.name);
      // Only what changes is sent, and one that can't be right stops all of it.
      if ((body.name !== undefined && !name) || (body.endsAt !== undefined && !endsAt) || (!name && !endsAt && body.most === undefined)) return null;
      return { do: "edit", club, ...(name && { name }), ...(endsAt && { endsAt }), ...(body.most !== undefined && { most }) };
    }
    case "picking": return typeof body.isOn === "boolean" ? { do: "picking", club, isOn: body.isOn } : null;
    case "wish": case "unwish": return show ? { do: body.do, club, show } : null;
    case "swap": return show ? { do: "swap", club, show, isWhole, upTo } : null;
    case "pick": return show && endsAt && days ? { do: "pick", club, show, isWhole, upTo, endsAt, days } : null;
    case "take": {
      const text = readTake(body.text);
      return isKey(body.round) && text !== null ? { do: "take", club, round: body.round, text } : null;
    }
    case "report": {
      const what = readReported(body.what);
      return what && isWhy(body.why) ? { do: "report", club, why: body.why, what } : null;
    }
    case "take down": return isKey(body.round) && handle ? { do: "take down", club, round: body.round, handle } : null;
    default: return null;
  }
}

const DAY_MS = 86_400_000;

/** How much there is to watch or read each day to be done in time, or null when that isn't known or it's too late. */
export function sayPace(episodes: number | null, watched: number, endsAt: Date, now = new Date(), isManga = false): string | null {
  const words = wordsFor(isManga);
  const left = (episodes ?? 0) - watched;
  const ms = endsAt.getTime() - now.getTime();
  if (episodes === 1 || left <= 0 || ms <= 0) return null;
  const count = `${left} ${words.part}${left === 1 ? "" : "s"} ${watched > 0 ? "left" : `to ${words.do}`}`;
  const days = Math.max(1, Math.floor(ms / DAY_MS));
  return days === 1 || left === 1 ? count : `${count}, ${Math.ceil(left / days)} a day`;
}

/** The end of the day so many days from today, where someone is. */
export const endIn = (days: number, now = new Date()): Date => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 23, 59);

const two = (n: number) => `${n}`.padStart(2, "0");
/** For a date box: "2027-01-03". */
export const toBox = (date: Date): string => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
/** The end of the day in a date box, where someone is. */
export function fromBox(value: string): Date {
  const [year = 0, month = 1, day = 1] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 23, 59);
}

const dayOf = (at: Date, more = 0) => new Date(at.getFullYear(), at.getMonth(), at.getDate() + more);

/** How many more days there are, by the calendar where someone is. 0 on the last day itself. */
export const daysLeft = (endsAt: Date, now = new Date()): number => Math.round((dayOf(endsAt).getTime() - dayOf(now).getTime()) / 86_400_000);

const MOST_IN_STRIP = 7;
/** The days to draw above a countdown: what's just gone, today, and up to the last one. With more in between than fit, a null stands for the rest. */
export function countdownDays(startedAt: Date, endsAt: Date, now = new Date()): ({ day: Date; is: "gone" | "today" | "ahead" | "last" } | null)[] {
  const left = daysLeft(endsAt, now);
  const been = daysLeft(now, startedAt);
  const isLong = left >= MOST_IN_STRIP;
  const before = Math.max(0, Math.min(been, isLong ? 1 : MOST_IN_STRIP - 1 - left));
  const steps = Array.from({ length: isLong ? MOST_IN_STRIP - 2 : before + left + 1 }, (_, i) => i - before);
  const days = steps.map((step) => ({ day: dayOf(now, step), is: step === left ? "last" as const : step < 0 ? "gone" as const : step === 0 ? "today" as const : "ahead" as const }));
  return isLong ? [...days, null, { day: dayOf(endsAt), is: "last" }] : days;
}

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
export const sayWhen = (at: Date, zone?: string): string =>
  `${at.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: zone })} at ${sayTime(at, zone)} ${sayZone(at, zone)}`;

/** The club's grade for a show: the average of everyone's. A place on Mt. Rushmore counts as an S+. Null without any. */
export function clubPlace(places: number[]): number | null {
  return places.length === 0 ? null : Math.round(places.reduce((sum, place) => sum + Math.max(place, 1), 0) / places.length);
}
