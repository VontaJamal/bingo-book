import { toIds } from "../../../../lib/village";
import { HAS_ACCOUNTS } from "../../../../lib/site";

const MOST = 8;

/** The first people who like a show, for its page. */
export async function GET(request: Request) {
  if (!HAS_ACCOUNTS) return new Response(null, { status: 404 });
  const ids = toIds(new URL(request.url).searchParams.get("anime"));
  if (ids.length === 0) return new Response(null, { status: 400 });
  const { firstWith } = await import("../../../../lib/server/village");
  // Someone can go private at any moment, so no copy of this is kept.
  return Response.json(await firstWith(ids, MOST), { headers: { "Cache-Control": "no-store" } });
}
