import { HAS_ACCOUNTS } from "../../../../lib/site";
import { readFront } from "../../../../lib/your-village";

const MOST_BYTES = 1_000;
const CHANGES_PER_MINUTE = 20;

const no = (status: number) => new Response(null, { status });

function parse(text: string | null): string[] | null {
  try {
    return readFront(JSON.parse(text ?? "null"));
  } catch {
    return null;
  }
}

/** Keeps who someone picked for their own page. Nobody picked means the newest again. */
export async function POST(request: Request) {
  if (!HAS_ACCOUNTS) return no(404);
  const [{ auth }, { isFromHere, isWithin, readUpTo }, { saveFront }] = await Promise.all([
    import("../../../../lib/server/auth"), import("../../../../lib/server/guard"), import("../../../../lib/server/your-village"),
  ]);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return no(401);
  if (!isFromHere(request)) return no(403);
  if (!(await isWithin(`front:${session.user.id}`, CHANGES_PER_MINUTE, 60))) return no(429);
  const handles = parse(await readUpTo(request, MOST_BYTES));
  if (!handles) return no(400);
  await saveFront(session.user.id, handles);
  return no(204);
}
