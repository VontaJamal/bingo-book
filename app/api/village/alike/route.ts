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
  const [{ auth }, { askerOf, isFromHere, isWithin, readUpTo }, { findAlike }] = await Promise.all([
    import("../../../../lib/server/auth"),
    import("../../../../lib/server/guard"),
    import("../../../../lib/server/village"),
  ]);
  if (!isFromHere(request)) return no(403);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!(await isWithin(`alike:${askerOf(request.headers, session?.user.id)}`, ASKS_PER_MINUTE, 60))) return no(429);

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
