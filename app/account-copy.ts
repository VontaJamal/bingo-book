import { createContext } from "react";
import type { Saved } from "../lib/saved-data";

/** What an account had when the server made the page. */
export interface AccountCopy {
  email: string;
  isOwner: boolean;
  saved: Saved;
}

/**
 * For pages the server makes for one person. `useCollection` shows this copy until the browser has its own, which on a
 * new device takes a moment. Without it, the page would start out empty and then jump.
 */
export const AccountCopyContext = createContext<AccountCopy | null>(null);
