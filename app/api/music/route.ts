import { toLookUp } from "../../../lib/music";
import { HAS_ACCOUNTS } from "../../../lib/site";

const PER_MINUTE = 10;
const MOST_BYTES = 10_000;

const no = (status: number) => new Response(null, { status });

/** Says what a short link leads to, for someone who's putting music on their profile. Null when that can't be found out. */
export async function POST(request: Request) {
  if (!HAS_ACCOUNTS) return no(404);
  const { auth } = await import("../../../lib/server/auth");
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return no(401);
  const { isFromHere, isWithin, readUpTo } = await import("../../../lib/server/guard");
  if (!isFromHere(request)) return no(403);
  if (!(await isWithin(`music:${session.user.id}`, PER_MINUTE, 60))) return no(429);

  const pasted = await readUpTo(request, MOST_BYTES);
  if (pasted === null) return no(413);
  if (!toLookUp(pasted)) return no(400);
  try {
    const { lookUp } = await import("../../../lib/server/music");
    return Response.json({ url: (await lookUp(pasted))?.url ?? null });
  } catch (error) {
    console.error("Music:", error);
    return no(502);
  }
}
