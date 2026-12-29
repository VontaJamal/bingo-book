import { type Born, readBorn } from "../../../lib/age";
import { HAS_ACCOUNTS } from "../../../lib/site";
import type { BornRequest } from "./types";

const MOST_BYTES = 200;
const TRIES_PER_MINUTE = 10;

const no = (status: number) => new Response(null, { status });

function parse(text: string | null): Born | null {
  try {
    const { month, year } = JSON.parse(text ?? "null") as Partial<BornRequest>;
    return readBorn(`${month}`, `${year}`);
  } catch {
    return null;
  }
}

/** Saves when someone was born, if their profile doesn't say yet. After that it stays, so nobody gets older by asking twice. */
export async function POST(request: Request) {
  if (!HAS_ACCOUNTS) return no(404);
  const [{ auth }, { db }, { isFromHere, isWithin, readUpTo }] = await Promise.all([
    import("../../../lib/server/auth"), import("../../../lib/server/db"), import("../../../lib/server/guard"),
  ]);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return no(401);
  if (!isFromHere(request)) return no(403);
  if (!(await isWithin(`born:${session.user.id}`, TRIES_PER_MINUTE, 60))) return no(429);

  const born = parse(await readUpTo(request, MOST_BYTES));
  if (!born) return no(400);
  await db.user.updateMany({ where: { id: session.user.id, born: null }, data: { born } });
  return no(204);
}
