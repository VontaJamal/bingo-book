import list from "../../../data/anime_list.json";
import { isTeen } from "../../../lib/age";
import { toBoard } from "../../../lib/board";
import { fromRow, knowsManga, NOTHING, type Saved, toRow, toSaved, whatChanged } from "../../../lib/saved-data";
import { HAS_ACCOUNTS } from "../../../lib/site";
import { withFineWhy } from "../../../lib/words";
import type { AccountReply, SaveRequest } from "./types";

const MOST_BYTES = 4_000_000;
const SAVES_PER_MINUTE = 60;
/** Nobody does more than this between two saves, and what they did is kept for good. */
const MOST_NEWS = 200;

const no = (status: number) => new Response(null, { status });

async function open(request: Request) {
  if (!HAS_ACCOUNTS) return null;
  const [{ auth, isOwner }, { db }, { isWaiting }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/db"), import("../../../lib/server/born")]);
  const session = await auth.api.getSession({ headers: request.headers });
  // Someone new hasn't said when they were born yet, so their list stays in the browser, like a visitor's.
  if (!session || (await isWaiting(session.user.id))) return null;
  return { user: session.user, isOwner: isOwner(session.user), db };
}

type Opened = NonNullable<Awaited<ReturnType<typeof open>>>;

async function answer({ user, isOwner, db }: Opened, status = 200) {
  const [row, person, waiting, reports, asks, clubAsks, { toProfile }] = await Promise.all([
    db.collection.findUnique({ where: { userId: user.id } }),
    db.user.findUniqueOrThrow({ where: { id: user.id }, select: { name: true, handle: true, code: true, isPrivate: true, isListed: true, born: true, blocked: { select: { id: true } } } }),
    isOwner ? import("../../../lib/server/blocked").then(({ countHeld }) => countHeld()) : 0,
    isOwner ? import("../../../lib/server/reports").then(({ countReports }) => countReports()) : 0,
    import("../../../lib/server/connections").then(({ countAsks }) => countAsks(user.id)),
    import("../../../lib/server/club").then(({ countClubAsks }) => countClubAsks(user.id)),
    import("../../../lib/server/profile"),
  ]);
  const reply: AccountReply = {
    user: { id: user.id, name: user.name, email: user.email },
    isOwner,
    waiting,
    reports,
    profile: toProfile(person),
    isTeen: isTeen(person.born),
    asks: isTeen(person.born) ? 0 : asks,
    clubAsks,
    saved: row ? fromRow(row) : NOTHING,
    version: row?.version ?? 0,
    ...(isOwner && !row && { start: toBoard(list) }),
  };
  return Response.json(reply, { status, headers: { "Cache-Control": "no-store" } });
}

/** Who's signed in, and everything they keep. */
export async function GET(request: Request) {
  const opened = await open(request);
  return opened ? answer(opened) : no(401);
}

/** Saves everything at once. Answers 409, with the newer copy, when another device saved first. */
export async function PUT(request: Request) {
  const opened = await open(request);
  if (!opened) return no(401);

  const { isFromHere, isWithin, readUpTo } = await import("../../../lib/server/guard");
  if (!isFromHere(request)) return no(403);
  if (!(await isWithin(`save:${opened.user.id}`, SAVES_PER_MINUTE, 60))) return no(429);

  const text = await readUpTo(request, MOST_BYTES);
  if (text === null) return no(413);
  let body: Partial<SaveRequest>;
  try {
    body = JSON.parse(text) as Partial<SaveRequest>;
  } catch {
    return no(400);
  }
  const sent = toSaved(body?.saved);
  const version = body?.version;
  if (!sent || !Number.isSafeInteger(version) || version === undefined || version < 0) return no(400);

  const { db, user } = opened;
  const userId = user.id;
  const { Prisma } = await import("../../../generated/prisma/client");
  const toColumns = (saved: Saved) => {
    const data = JSON.parse(JSON.stringify(toRow(saved))) as { board: object | null; seen: object[]; watch: object[] };
    // Leaving out an empty board would keep the old one, with everything that was hidden in it.
    return { ...data, board: data.board ?? Prisma.DbNull };
  };

  const isSaved = await db.$transaction(async (tx) => {
    if (version === 0) {
      // Someone's first save is their whole list, which isn't something they just did.
      const { count } = await tx.collection.createMany({ data: { userId, ...toColumns(withFineWhy(sent, null)) }, skipDuplicates: true });
      return count === 1;
    }
    const row = await tx.collection.findUnique({ where: { userId } });
    if (!row) return false;
    const before = fromRow(row);
    const saved = knowsManga(body.saved) ? sent : { ...sent, manga: before.manga };
    const { count } = await tx.collection.updateMany({ where: { userId, version }, data: { ...toColumns(withFineWhy(saved, before)), version: version + 1 } });
    if (count === 0) return false;
    await tx.activity.createMany({ data: whatChanged(before, saved).slice(0, MOST_NEWS).map((did) => ({ userId, ...did })) });
    return true;
  });
  if (isSaved) {
    // The save itself is done. A copy that's behind catches up with the next one.
    const { syncTaste } = await import("../../../lib/server/taste");
    await syncTaste(userId).catch((error: unknown) => console.error("The Village is behind:", error));
  }
  return isSaved ? Response.json({ version: version + 1 }) : answer(opened, 409);
}
