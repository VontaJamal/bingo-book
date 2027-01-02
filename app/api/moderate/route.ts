import { HAS_ACCOUNTS } from "../../../lib/site";
import type { ModerateRequest } from "./types";

const MOST_BYTES = 1_000;
const CHANGES_PER_MINUTE = 30;

const no = (status: number) => new Response(null, { status });

function parse(text: string | null): ModerateRequest | null {
  try {
    const { action, handle, id } = JSON.parse(text ?? "null") as Record<string, unknown>;
    if ((action === "block" || action === "delete") && typeof handle === "string") return { action, handle };
    return (action === "unblock" || action === "done" || action === "take down" || action === "end club") && typeof id === "string" ? { action, id } : null;
  } catch {
    return null;
  }
}

/** Blocks, unblocks or deletes someone, or settles a report. For everyone but the owner of the site, it isn't there. */
export async function POST(request: Request) {
  if (!HAS_ACCOUNTS) return no(404);
  const [{ auth, isOwner }, { moderate }, { isFromHere, isWithin, readUpTo }] = await Promise.all([
    import("../../../lib/server/auth"), import("../../../lib/server/moderate"), import("../../../lib/server/guard"),
  ]);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || !isOwner(session.user)) return no(404);
  if (!isFromHere(request)) return no(403);
  if (!(await isWithin(`moderate:${session.user.id}`, CHANGES_PER_MINUTE, 60))) return no(429);

  const asked = parse(await readUpTo(request, MOST_BYTES));
  if (!asked) return no(400);
  return no((await moderate(asked)) ? 204 : 404);
}
