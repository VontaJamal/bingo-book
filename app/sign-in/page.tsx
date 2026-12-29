import "../fonts";
import "../board/board.css";
import "./sign-in.css";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { AGE_COOKIE, UNDER } from "../../lib/age";
import { HAS_ACCOUNTS } from "../../lib/site";
import { SignIn } from "./sign-in";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth, WAYS }, { logsCodes }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/email")]);
  if (await auth.api.getSession({ headers: await headers() })) redirect("/me");
  return <SignIn ways={WAYS} logsCodes={logsCodes} error={(await searchParams).error} isUnder={(await cookies()).get(AGE_COOKIE)?.value === UNDER} />;
}
