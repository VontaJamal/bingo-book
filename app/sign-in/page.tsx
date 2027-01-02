import "../fonts";
import "../board/board.css";
import "./sign-in.css";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { AGE_COOKIE, UNDER } from "../../lib/age";
import { readReturn } from "../../lib/return";
import { HAS_ACCOUNTS } from "../../lib/site";
import { SignIn } from "./sign-in";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; to?: string | string[] }> }) {
  if (!HAS_ACCOUNTS) notFound();
  const { error, to } = await searchParams;
  const home = readReturn(to);
  const [{ auth, WAYS }, { logsCodes }, { isWaiting }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/email"), import("../../lib/server/born")]);
  const session = await auth.api.getSession({ headers: await headers() });
  // Until someone new has said when they were born, the whole site shows them as signed out. So "Sign in" has to open this page, not the question.
  if (session && !(await isWaiting(session.user.id))) redirect(home ?? "/me");
  return <SignIn ways={WAYS} logsCodes={logsCodes} error={error} home={home} isUnder={(await cookies()).get(AGE_COOKIE)?.value === UNDER} />;
}
