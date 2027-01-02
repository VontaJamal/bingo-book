import { isKey } from "./family";

/** How long a link works, and the numbers that come after it. Every friend can open the same one. */
export const LINK_HOURS = 24;
export const MOST_FRIENDS = 100;
/** How many people can have opened a link whose numbers weren't typed yet. */
export const MOST_OPEN = 30;

/** What someone under 18 sees on their own page. */
export interface Friends {
  friends: { id: string; name: string; handle: string }[];
  /** When the link they made stops working. */
  link: { endsAt: string } | null;
  /** They're too young to do this without a parent who's connected. */
  needsParent: boolean;
}

export type FriendsRequest =
  | { do: "make" }
  /** Stops the link, and the numbers that came from it. */
  | { do: "cancel" }
  | { do: "open"; key: string }
  | { do: "finish"; code: string }
  /** Either of the two ends it. */
  | { do: "end"; id: string }
  /** A parent of one of the two says no to it, or takes that back. */
  | { do: "stop"; id: string }
  | { do: "allow"; id: string };

/** Why something didn't happen, for the page to say. */
export type Refusal = "not for you" | "no name" | "held" | "parent first" | "gone" | "yours" | "already" | "too many" | "wrong code" | "stopped";
/** `key` is only there right after making a link, and `name` is who someone just became friends with. */
export type FriendsReply = { key?: string; name?: string } | { refused: Refusal };

export const friendsHref = (key: string) => `/friends/${key}`;

export function readRequest(body: unknown): FriendsRequest | null {
  const ask = body as Partial<Record<"do" | "key" | "code" | "id", unknown>> | null;
  switch (ask?.do) {
    case "make": case "cancel": return { do: ask.do };
    case "open": return isKey(ask.key) ? { do: "open", key: ask.key } : null;
    case "finish": return typeof ask.code === "string" && /^\d{6}$/.test(ask.code) ? { do: "finish", code: ask.code } : null;
    case "end": case "stop": case "allow": return typeof ask.id === "string" && ask.id.length <= 50 ? { do: ask.do, id: ask.id } : null;
    default: return null;
  }
}

/** Where signing in may send someone back to: only a friend link, never another site. */
export const readReturn = (to: unknown): string | null => (typeof to === "string" && isKey(/^\/friends\/(.+)$/.exec(to)?.[1]) ? to : null);
