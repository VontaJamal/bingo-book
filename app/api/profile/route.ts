import { HAS_ACCOUNTS } from "../../../lib/site";
import type { ProfileRequest } from "./types";

const no = (status: number) => new Response(null, { status });

/** Changes someone's own name, or who can see their profile. */
export async function POST(request: Request) {
  if (!HAS_ACCOUNTS) return no(404);
  const [{ auth }, { changeProfile }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/profile")]);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return no(401);

  const body = (await request.json().catch(() => null)) as ProfileRequest | null;
  const name = body?.name;
  const isPrivate = body?.isPrivate;
  const isName = typeof name === "string" && name.trim().length > 0 && name.length <= 40;
  if (!body || (name !== undefined && !isName) || (isPrivate !== undefined && typeof isPrivate !== "boolean")) return no(400);

  const profile = await changeProfile(session.user.id, {
    ...(name !== undefined && { name: name.trim() }),
    ...(isPrivate !== undefined && { isPrivate }),
  });
  return profile ? Response.json(profile) : no(400);
}
