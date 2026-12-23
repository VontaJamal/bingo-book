import { createHash } from "node:crypto";
import { readAsked } from "../../../../lib/alike";
import { HAS_ACCOUNTS } from "../../../../lib/site";

const MOST_BYTES = 200_000;
const ASKS_PER_MINUTE = 30;

const no = (status: number) => new Response(null, { status });

/**
 * Who likes the same shows. The page sends what's ranked in the browser, so it works before someone
 * has an account too. Nothing about it is kept.
 */
export async function POST(request: Request) {
  if (!HAS_ACCOUNTS) return no(404);
  const [{ auth }, { isFromHere, isWithin, readUpTo }, { findAlike }, { IS_WORKER }] = await Promise.all([
    import("../../../../lib/server/auth"),
    import("../../../../lib/server/guard"),
    import("../../../../lib/server/people"),
    import("../../../../lib/server/worker"),
  ]);
  if (!isFromHere(request)) return no(403);
  const session = await auth.api.getSession({ headers: request.headers });
  // Only Cloudflare's own header says for sure which computer it is.
  const computer = (IS_WORKER && request.headers.get("cf-connecting-ip")) || "here";
  const who = session?.user.id ?? createHash("sha256").update(computer).digest("hex");
  if (!(await isWithin(`alike:${who}`, ASKS_PER_MINUTE, 60))) return no(429);

  const text = await readUpTo(request, MOST_BYTES);
  if (text === null) return no(413);
  let asked: unknown;
  try {
    asked = JSON.parse(text);
  } catch {
    return no(400);
  }
  const mine = readAsked(asked);
  return mine ? Response.json(await findAlike(mine, session?.user.id), { headers: { "Cache-Control": "no-store" } }) : no(400);
}
