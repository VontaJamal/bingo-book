import { type Found, toCode } from "../village";
import { askerOf, isWithin } from "./guard";
import { handleFor } from "./village";

const LOOKUPS_PER_MINUTE = 20;

/** Whose ID this is, or why it doesn't open a profile. */
export async function lookUp(typed: string, from: Headers, viewerId: string | undefined): Promise<Found> {
  const code = toCode(typed);
  if (!code) return { problem: "An ID is 5 letters and numbers, like K7M2Q." };
  // So nobody can go through all of them.
  if (!(await isWithin(`id:${askerOf(from, viewerId)}`, LOOKUPS_PER_MINUTE, 60))) return { problem: "That’s a lot of IDs. Try again in a minute." };
  const handle = await handleFor(code, viewerId);
  return handle ? { handle } : { problem: "That ID didn’t open a profile. Check it again, or it may be private." };
}
