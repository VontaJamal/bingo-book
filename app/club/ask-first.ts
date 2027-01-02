import { redirect } from "next/navigation";

/** Someone new says when they were born on /me before anything else, and that page sends them back to `to`. */
export async function askFirst(userId: string, to: string) {
  const { isWaiting } = await import("../../lib/server/born");
  if (await isWaiting(userId)) redirect(`/me?to=${to}`);
}
