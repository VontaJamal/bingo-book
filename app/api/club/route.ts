import { readRequest } from "../../../lib/club";
import { HAS_ACCOUNTS } from "../../../lib/site";

/** Room for the longest take, also in Japanese. */
const MOST_BYTES = 40_000;
const CHANGES_PER_MINUTE = 40;

const no = (status: number) => new Response(null, { status });

/** The clubs someone is in, with what each one is watching, for their watch list. */
export async function GET(request: Request) {
  if (!HAS_ACCOUNTS) return no(404);
  const { auth } = await import("../../../lib/server/auth");
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return no(401);
  const { clubsOf } = await import("../../../lib/server/club");
  return Response.json(await clubsOf(session.user.id), { headers: { "Cache-Control": "no-store" } });
}

/** Every change to a club. Answers 409 with the reason when it isn't possible. */
export async function POST(request: Request) {
  if (!HAS_ACCOUNTS) return no(404);
  const [{ auth }, { isFromHere, isWithin, readUpTo }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/guard")]);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return no(401);
  if (!isFromHere(request)) return no(403);
  if (!(await isWithin(`club:${session.user.id}`, CHANGES_PER_MINUTE, 60))) return no(429);

  const text = await readUpTo(request, MOST_BYTES);
  if (text === null) return no(413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return no(400);
  }
  const ask = readRequest(body);
  if (!ask) return no(400);
  const { changeClub } = await import("../../../lib/server/club");
  const answer = await changeClub(session.user.id, ask);
  return Response.json(answer, { status: "refused" in answer ? 409 : 200, headers: { "Cache-Control": "no-store" } });
}
