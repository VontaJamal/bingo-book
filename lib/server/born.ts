import { ageOf, type Born, isTeen, isUnasked, YOUNGEST } from "../age";
import { db } from "./db";
import { syncTaste } from "./taste";

/** Whether someone signed in for the first time and hasn't said when they were born. Until then nothing is saved for them. */
export const isWaiting = async (id: string): Promise<boolean> =>
  isUnasked(await db.user.findUniqueOrThrow({ where: { id }, select: { born: true, createdAt: true } }));

/**
 * Saves when someone was born, if their account doesn't say yet. After that it stays, so nobody gets older by asking twice.
 * Someone new who's too young, or `wasTooYoung` a moment ago, can't stay: false, and everything that signing in saved is gone.
 */
export async function saveBorn(id: string, born: Born, wasTooYoung: boolean): Promise<boolean> {
  const user = await db.user.findUniqueOrThrow({ where: { id }, select: { born: true, createdAt: true } });
  if (user.born !== null) return true;
  if (isUnasked(user) && (wasTooYoung || ageOf(born) < YOUNGEST)) {
    await db.$transaction([
      // The line of an account that waits for the owner's yes has their name in it, and would stay without the account.
      db.blocked.deleteMany({ where: { userId: id, isHeld: true } }),
      db.user.deleteMany({ where: { id, born: null } }),
    ]);
    return false;
  }

  // Someone who's too young for the Village leaves it, and joins again themselves once they're old enough.
  const leaves = isTeen(born);
  const { count } = await db.user.updateMany({ where: { id, born: null }, data: { born, ...(leaves && { isListed: false }) } });
  if (count > 0 && leaves) await syncTaste(id).catch((error: unknown) => console.error("The Village is behind:", error));
  return true;
}
