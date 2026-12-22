import "./board/board.css";
import "./landing/landing.css";
import { getSessionCookie } from "better-auth/cookies";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import catalog from "../data/catalog.json";
import type { SavedCategory } from "../lib/catalog";
import { HAS_LIST } from "../lib/has-list";
import { forLanding } from "../lib/landing";
import { SHOWS, START } from "../lib/shows";
import { HAS_ACCOUNTS } from "../lib/site";
import { BoardPage } from "./board/board";
import { Home } from "./home";

export const metadata: Metadata = { title: "Anime rankings" };

const landing = forLanding(catalog as unknown as Record<string, SavedCategory>);

export default async function Page() {
  if (!HAS_ACCOUNTS) return <BoardPage listed={SHOWS} start={START} />;
  // The cookies only pick which page comes first. They don't prove who anyone is.
  const isVisitor = !getSessionCookie(await headers()) && !(await cookies()).has(HAS_LIST);
  return <Home listed={SHOWS} start={START} landing={landing} isVisitor={isVisitor} />;
}
