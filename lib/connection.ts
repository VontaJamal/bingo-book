/** How two villagers stand, seen by one of them. "asked" waits for the other one, and "asks" waits for them. */
export type Tie = "none" | "asked" | "asks" | "connected";

/** What the profile of someone else offers. "out", "nameless" and "hidden" are what the one looking has to do first. "held" waits for the owner of the site, and "teen" until they're old enough. "closed" is after a no. */
export type Offer = Tie | "closed" | "out" | "nameless" | "hidden" | "held" | "teen";

/** Two people share one row, whoever asked, so they can't end up with two. */
export const pairOf = (one: string, other: string): { a: string; b: string } => (one < other ? { a: one, b: other } : { a: other, b: one });

/** After a no, only the one who said it can ask. */
export const tieOf = (row: { askedBy: string; acceptedAt: Date | null; refusedBy: string | null } | null, me: string): Tie | "closed" =>
  !row || row.refusedBy === me ? "none" : row.refusedBy ? "closed" : row.acceptedAt ? "connected" : row.askedBy === me ? "asked" : "asks";

/** How many people asked and wait for your answer, the same everywhere. The ones you asked are "Waiting to connect". */
export const sayPending = (count: number): string => (count === 1 ? "1 connection pending" : `${count} connections pending`);
