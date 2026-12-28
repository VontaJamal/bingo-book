import { HAS_ACCOUNTS } from "../../../lib/site";
import { problemIn } from "../../../lib/words";
import type { ProfileRequest } from "./types";

const MOST_BYTES = 1_000;
const CHANGES_PER_MINUTE = 20;

/** Control characters, and the ones that turn the text around it back to front. */
const HIDDEN = /[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu;

const no = (status: number) => new Response(null, { status });

function parse(text: string | null): ProfileRequest | null {
  try {
    return JSON.parse(text ?? "null") as ProfileRequest | null;
  } catch {
    return null;
  }
}

/** Changes someone's own name, or who can see and find their profile. */
export async function POST(request: Request) {
  if (!HAS_ACCOUNTS) return no(404);
  const [{ auth }, { changeProfile }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/profile")]);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return no(401);

  const { isFromHere, isWithin, readUpTo } = await import("../../../lib/server/guard");
  if (!isFromHere(request)) return no(403);
  if (!(await isWithin(`profile:${session.user.id}`, CHANGES_PER_MINUTE, 60))) return no(429);

  const body = parse(await readUpTo(request, MOST_BYTES));
  const name = typeof body?.name === "string" ? body.name.replace(HIDDEN, "").trim() : body?.name;
  const isPrivate = body?.isPrivate;
  const isListed = body?.isListed;
  const isName = typeof name === "string" && name.length > 0 && name.length <= 40 && !problemIn(name);
  if (!body || (name !== undefined && !isName) || (isPrivate !== undefined && typeof isPrivate !== "boolean") || (isListed !== undefined && typeof isListed !== "boolean")) return no(400);

  const profile = await changeProfile(session.user.id, {
    ...(name !== undefined && { name }),
    ...(isPrivate !== undefined && { isPrivate }),
    ...(isListed !== undefined && { isListed }),
  });
  return profile ? Response.json(profile) : no(400);
}
