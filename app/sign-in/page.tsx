import "../fonts";
import "../board/board.css";
import "./sign-in.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { readReturn } from "../../lib/club";
import { HAS_ACCOUNTS } from "../../lib/site";
import { SignIn } from "./sign-in";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; to?: string | string[] }> }) {
  if (!HAS_ACCOUNTS) notFound();
  const { error, to } = await searchParams;
  const home = readReturn(to) ?? "/me";
  const { auth, WAYS } = await import("../../lib/server/auth");
  if (await auth.api.getSession({ headers: await headers() })) redirect(home);
  return <SignIn ways={WAYS} error={error} home={home} />;
}
