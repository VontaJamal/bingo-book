import { cookies } from "next/headers";
import { AGE_COOKIE, type Born, readBorn, UNDER, UNDER_SECONDS } from "../../../lib/age";
import { HAS_ACCOUNTS } from "../../../lib/site";
import type { BornReply, BornRequest } from "./types";

const MOST_BYTES = 200;
const TRIES_PER_MINUTE = 10;

const no = (status: number) => new Response(null, { status });

function parse(text: string | null): Born | null {
  try {
    const { month, day, year } = JSON.parse(text ?? "null") as Partial<BornRequest>;
    return readBorn(`${month}`, `${day}`, `${year}`);
  } catch {
    return null;
  }
}

/** Takes someone's answer. Someone new who's too young is signed out, and this browser remembers it for a day. */
export async function POST(request: Request) {
  if (!HAS_ACCOUNTS) return no(404);
  const [{ auth }, { saveBorn }, { isFromHere, isWithin, readUpTo }] = await Promise.all([
    import("../../../lib/server/auth"), import("../../../lib/server/born"), import("../../../lib/server/guard"),
  ]);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return no(401);
  if (!isFromHere(request)) return no(403);
  if (!(await isWithin(`born:${session.user.id}`, TRIES_PER_MINUTE, 60))) return no(429);

  const born = parse(await readUpTo(request, MOST_BYTES));
  if (!born) return no(400);
  const wasTooYoung = (await cookies()).get(AGE_COOKIE)?.value === UNDER;
  const reply: BornReply = { isIn: await saveBorn(session.user.id, born, wasTooYoung) };
  const response = Response.json(reply);
  if (reply.isIn) return response;

  // Set by hand, because `cookies()` would write the ones from signing out again without their end.
  const isSecure = process.env.BETTER_AUTH_URL?.startsWith("https:");
  response.headers.append("Set-Cookie", `${AGE_COOKIE}=${UNDER}; Path=/; Max-Age=${UNDER_SECONDS}; HttpOnly; SameSite=Lax${isSecure ? "; Secure" : ""}`);
  const { headers } = await auth.api.signOut({ headers: request.headers, returnHeaders: true });
  for (const cookie of headers.getSetCookie()) response.headers.append("Set-Cookie", cookie);
  return response;
}
