import "../../fonts";
import "../../board/board.css";
import "../../profile/profile.css";
import "../../profile/name-form.css";
import "./yours.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { isTeen } from "../../../lib/age";
import { HAS_ACCOUNTS } from "../../../lib/site";
import { YourVillage } from "./yours";

export const metadata: Metadata = { title: "Your Village", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Everyone someone is connected with. Only they can open it. */
export default async function Page() {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth }, { db }, { yourVillage }] = await Promise.all([import("../../../lib/server/auth"), import("../../../lib/server/db"), import("../../../lib/server/your-village")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const { born } = await db.user.findUniqueOrThrow({ where: { id: session.user.id }, select: { born: true } });
  // They say when they were born there first, and someone too young has friends there instead.
  if (born === null || isTeen(born)) redirect("/me");
  return <YourVillage {...await yourVillage(session.user.id)} />;
}
