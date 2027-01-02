import { readReturn as toClub } from "./club";
import { readReturn as toFamily } from "./family";

/** Where signing in may send someone back to: a club or a family link, never another site. */
export const readReturn = (to: unknown): string | null => toClub(to) ?? toFamily(to);
