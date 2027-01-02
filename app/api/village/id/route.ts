import { HAS_ACCOUNTS } from "../../../../lib/site";

/** Whose ID this is, so the box for it can go straight to their profile. */
export async function GET(request: Request) {
  if (!HAS_ACCOUNTS) return new Response(null, { status: 404 });
  const typed = (new URL(request.url).searchParams.get("id") ?? "").slice(0, 40);
  const [{ auth }, { lookUp }] = await Promise.all([import("../../../../lib/server/auth"), import("../../../../lib/server/look-up")]);
  const session = await auth.api.getSession({ headers: request.headers });
  // Someone can go private at any moment, so no copy of this is kept.
  return Response.json(await lookUp(typed, request.headers, session?.user.id), { headers: { "Cache-Control": "no-store" } });
}
