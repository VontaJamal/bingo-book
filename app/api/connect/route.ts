import { HAS_ACCOUNTS } from "../../../lib/site";
import type { ConnectReply, ConnectRequest } from "./types";

const MOST_BYTES = 1_000;
const CHANGES_PER_MINUTE = 20;

const no = (status: number) => new Response(null, { status });

function parse(text: string | null): Partial<ConnectRequest> | null {
  try {
    return JSON.parse(text ?? "null") as Partial<ConnectRequest> | null;
  } catch {
    return null;
  }
}

/** Connects with someone, or stops. Answers 409 to someone who has no name yet or is private. */
export async function POST(request: Request) {
  if (!HAS_ACCOUNTS) return no(404);
  const [{ auth }, { connect, disconnect }, { isFromHere, isWithin, readUpTo }] = await Promise.all([
    import("../../../lib/server/auth"), import("../../../lib/server/connections"), import("../../../lib/server/guard"),
  ]);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return no(401);
  if (!isFromHere(request)) return no(403);
  if (!(await isWithin(`connect:${session.user.id}`, CHANGES_PER_MINUTE, 60))) return no(429);

  const body = parse(await readUpTo(request, MOST_BYTES));
  if (typeof body?.handle !== "string" || typeof body.isOn !== "boolean") return no(400);
  const tie = await (body.isOn ? connect : disconnect)(session.user.id, body.handle);
  if (tie === null) return no(404);
  return tie === "not yet" ? no(409) : Response.json({ tie } satisfies ConnectReply);
}
