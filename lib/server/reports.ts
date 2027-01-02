import type { ReportRequest } from "../../app/api/moderate/types";
import type { ClubRequest } from "../club";
import { isWhy, WHYS } from "../report";
import { isGrown } from "../age";
import { owners } from "./auth";
import { close, hold } from "./club";
import { db } from "./db";
import { sendReportNote } from "./email";
import { isWithinToday } from "./guard";

/** Every report is on the page. The emails only say to look there, and share the day's emails with the sign-in codes. */
const NOTES_PER_DAY = 5;
/** How many reports of one person can wait for the owner. */
const MOST_OPEN = 20;
/** Whoever has been in a club the longest runs it, see lib/server/club.ts. */
const FIRST_IN = [{ joinedAt: "asc" as const }, { userId: "asc" as const }];

type Ask = Extract<ClubRequest, { do: "report" }>;

/** Who a report is about and what they wrote. Null when whoever reports it can't see that, or when it's their own. */
async function look(userId: string, { club: clubId, what }: Ask) {
  const club = await db.club.findUnique({
    where: { id: clubId },
    select: {
      name: true, isPublic: true, endedAt: true,
      members: { where: { leftAt: null }, orderBy: FIRST_IN, select: { userId: true, user: { select: { handle: true, blocked: { select: { id: true } } } } } },
      asks: { where: { isRefused: false }, select: { userId: true, user: { select: { handle: true } } } },
    },
  });
  if (!club) return null;
  const here = club.members.filter(({ user }) => !user.blocked);
  const host = here[0]?.userId;
  const isIn = here.some((one) => one.userId === userId);
  if (what.kind === "club") {
    const canFind = club.isPublic && !club.endedAt && isGrown((await db.user.findUnique({ where: { id: userId }, select: { born: true } }))?.born ?? null);
    return host && host !== userId && (isIn || canFind) ? { clubName: club.name, aboutId: host, text: "", roundId: "" } : null;
  }
  if (!isIn) return null;
  // Only the one who runs the club sees who wants to join.
  const people = [...here, ...(host === userId ? club.asks : [])];
  const aboutId = people.find(({ user }) => user.handle === what.handle)?.userId;
  if (!aboutId || aboutId === userId) return null;
  if (what.kind === "person") return { clubName: club.name, aboutId, text: "", roundId: "" };
  const take = await db.clubTake.findFirst({ where: { roundId: what.round, userId: aboutId, isTakenDown: false, round: { clubId } }, select: { text: true } });
  return take && { clubName: club.name, aboutId, text: take.text, roundId: what.round };
}

/** Keeps a report for the owner of the site, and tells them by email. False when there's nothing like that for them to report. */
export async function report(userId: string, ask: Ask): Promise<boolean> {
  const found = await look(userId, ask);
  if (!found) return false;
  // Someone who reports everything hears the same as everyone else.
  if ((await db.report.count({ where: { byId: userId } })) >= MOST_OPEN) return true;
  const { count } = await db.report.createMany({ data: { ...found, byId: userId, clubId: ask.club, kind: ask.what.kind, why: ask.why }, skipDuplicates: true });
  const [owner] = owners;
  // The report is in either way.
  if (count > 0 && owner && (await isWithinToday("report-notes", NOTES_PER_DAY))) await sendReportNote(owner).catch((error: unknown) => console.error("Report note:", error));
  return true;
}

export const countReports = (): Promise<number> => db.report.count();

/** Every report, the first one first. */
export async function allReports() {
  const rows = await db.report.findMany({
    orderBy: { at: "asc" },
    include: { by: { select: { name: true } }, about: { select: { name: true, handle: true } }, club: { select: { endedAt: true } } },
  });
  return rows.map(({ id, kind, why, text, at, clubName, club, by, about }) => ({
    id, text, clubName,
    kind: kind as Ask["what"]["kind"],
    why: isWhy(why) ? WHYS[why] : WHYS.other,
    at: at.toISOString(),
    by: by?.name ?? null,
    name: about.name,
    handle: about.handle,
    hasEnded: !club || club.endedAt !== null,
  }));
}

/** Takes what a report is about off the site, if the owner says so, and the reports about it are done. */
export async function settle({ action, id }: ReportRequest): Promise<boolean> {
  const row = await db.report.findUnique({ where: { id } });
  if (!row) return false;
  const { kind, aboutId, clubId, roundId } = row;
  if (action === "take down") {
    if (kind !== "take") return false;
    await db.$transaction([
      // The row stays, so they can't put it back.
      db.clubTake.updateMany({ where: { roundId, userId: aboutId }, data: { text: "", isTakenDown: true } }),
      db.report.deleteMany({ where: { kind, roundId, aboutId } }),
    ]);
    return true;
  }
  if (action === "end club") {
    if (!clubId) return false;
    await db.$transaction(async (tx) => {
      const club = await hold(tx, clubId);
      if (club && !club.endedAt) await close(tx, clubId);
      await tx.report.deleteMany({ where: { clubId, kind: "club" } });
    });
    return true;
  }
  await db.report.deleteMany({ where: { id } });
  return true;
}
