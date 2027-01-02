import { type FriendsRequest, readRequest } from "../../../lib/friends";
import { HAS_ACCOUNTS } from "../../../lib/site";

const MOST_BYTES = 500;
const CHANGES_PER_MINUTE = 10;

const no = (status: number) => new Response(null, { status });

function parse(text: string | null): FriendsRequest | null {
  try {
    return readRequest(JSON.parse(text ?? "null"));
  } catch {
    return null;
  }
}

/** Makes, opens, finishes and ends friend links, and lets a parent stop one. Answers 409 with the reason when it isn't possible. */
export async function POST(request: Request) {
  if (!HAS_ACCOUNTS) return no(404);
  const [{ auth }, { changeFriends }, { isFromHere, isWithin, readUpTo }] = await Promise.all([
    import("../../../lib/server/auth"), import("../../../lib/server/friends"), import("../../../lib/server/guard"),
  ]);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return no(401);
  if (!isFromHere(request)) return no(403);
  if (!(await isWithin(`friends:${session.user.id}`, CHANGES_PER_MINUTE, 60))) return no(429);

  const ask = parse(await readUpTo(request, MOST_BYTES));
  if (!ask) return no(400);
  const reply = await changeFriends(session.user.id, ask);
  return Response.json(reply, { status: "refused" in reply ? 409 : 200, headers: { "Cache-Control": "no-store" } });
}
