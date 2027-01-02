import { readReturn as toClub } from "./club";
import { readReturn as toFamily } from "./family";
import { readReturn as toFriends } from "./friends";

/** Where signing in may send someone back to: a club, a family link or a friend link, never another site. */
export const readReturn = (to: unknown): string | null => toClub(to) ?? toFamily(to) ?? toFriends(to);
