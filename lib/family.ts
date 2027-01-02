/** Who a family link can be for. They're words from here and never someone's own, so nothing an adult types reaches a kid. */
export const ROLES = { mom: "Mom", dad: "Dad", stepparent: "Stepparent", guardian: "Guardian" } as const;
export type Role = keyof typeof ROLES;
const isRole = (value: unknown): value is Role => typeof value === "string" && Object.hasOwn(ROLES, value);

/** How long a link works, and the numbers that come after it. */
export const LINK_HOURS = 24;
export const MOST_PARENTS = 4;
export const MOST_KIDS = 6;

export interface Waiting { id: string; role: Role; endsAt: string }

/** A friend of someone's kid. A parent sees the name and no profile. */
export interface KidsFriend { id: string; name: string; isStopped: boolean }

/** What someone's own page shows. A kid has the first two, and a grown-up the last one. */
export interface Family {
  /** Who can see their profile. */
  parents: { id: string; role: Role; since: string }[];
  /** The link they made that isn't finished. */
  waiting: Waiting | null;
  kids: { id: string; name: string; handle: string; friends: KidsFriend[] }[];
}

export type FamilyRequest =
  | { do: "make"; role: Role }
  | { do: "open"; key: string }
  | { do: "finish"; code: string }
  /** Takes back a link, or ends what came of it. Either of the two can. */
  | { do: "end"; id: string };

/** Why something didn't happen, for the page to say. */
export type Refusal = "not for you" | "no name" | "held" | "gone" | "already" | "too many" | "wrong code";
/** `key` is only there right after making a link. The database has a hash of it. */
export type FamilyReply = { key?: string } | { refused: Refusal };

const KEY = /^[\w-]{32}$/;
export const isKey = (value: unknown): value is string => typeof value === "string" && KEY.test(value);
export const familyHref = (key: string) => `/family/${key}`;

export function readRequest(body: unknown): FamilyRequest | null {
  const ask = body as Partial<Record<"do" | "role" | "key" | "code" | "id", unknown>> | null;
  if (ask?.do === "make" && isRole(ask.role)) return { do: "make", role: ask.role };
  if (ask?.do === "open" && isKey(ask.key)) return { do: "open", key: ask.key };
  if (ask?.do === "finish" && typeof ask.code === "string" && /^\d{6}$/.test(ask.code)) return { do: "finish", code: ask.code };
  if (ask?.do === "end" && typeof ask.id === "string" && ask.id.length <= 50) return { do: "end", id: ask.id };
  return null;
}

/** "your mom and your dad" */
export const sayParents = (roles: Role[]): string => list(roles.map((role) => `your ${role}`));
const list = (all: string[]) => new Intl.ListFormat("en").format(new Set(all));

/** Everyone who can see the profile of someone under 18: "you, your mom and the friends you added". */
export const sayViewers = (roles: Role[], hasFriends: boolean): string =>
  list(["you", ...roles.map((role) => `your ${role}`), ...(hasFriends ? ["the friends you added"] : [])]);

/** Where signing in may send someone back to: only a family link, never another site. */
export const readReturn = (to: unknown): string | null => (typeof to === "string" && isKey(/^\/family\/(.+)$/.exec(to)?.[1]) ? to : null);
