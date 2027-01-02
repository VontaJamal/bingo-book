import { HAS_ACCOUNTS } from "../../../../lib/site";
import { readGroup, readId, type SavedGroup } from "../../../../lib/your-village";

/** Enough for a group with everyone in it. */
const MOST_BYTES = 150_000;
const CHANGES_PER_MINUTE = 20;

const no = (status: number) => new Response(null, { status });

function parse(text: string | null): unknown {
  try {
    return JSON.parse(text ?? "null");
  } catch {
    return null;
  }
}

/** Who's asking and what they sent, or why not. */
async function read(request: Request): Promise<{ me: string; body: unknown } | Response> {
  if (!HAS_ACCOUNTS) return no(404);
  const [{ auth }, { isFromHere, isWithin, readUpTo }] = await Promise.all([import("../../../../lib/server/auth"), import("../../../../lib/server/guard")]);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return no(401);
  if (!isFromHere(request)) return no(403);
  if (!(await isWithin(`groups:${session.user.id}`, CHANGES_PER_MINUTE, 60))) return no(429);
  return { me: session.user.id, body: parse(await readUpTo(request, MOST_BYTES)) };
}

/** Makes or changes one of someone's own groups. Answers 409 when they have too many. */
export async function POST(request: Request) {
  const asked = await read(request);
  if (asked instanceof Response) return asked;
  const group = readGroup(asked.body);
  if (!group) return no(400);
  const { saveGroup } = await import("../../../../lib/server/your-village");
  const id = await saveGroup(asked.me, group);
  if (id === null) return no(404);
  return id === "full" ? no(409) : Response.json({ id } satisfies SavedGroup);
}

export async function DELETE(request: Request) {
  const asked = await read(request);
  if (asked instanceof Response) return asked;
  const id = readId(asked.body);
  if (!id) return no(400);
  const { deleteGroup } = await import("../../../../lib/server/your-village");
  await deleteGroup(asked.me, id);
  return no(204);
}
