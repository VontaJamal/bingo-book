import "./board/board.css";
import "./landing/landing.css";
import { getSessionCookie } from "better-auth/cookies";
import type { Metadata } from "next";
import { headers } from "next/headers";
import catalog from "../data/catalog.json";
import type { SavedCategory } from "../lib/catalog";
import { forLanding } from "../lib/landing";
import { SHOWS, START } from "../lib/shows";
import { HAS_ACCOUNTS } from "../lib/site";
import { BoardPage } from "./board/board";
import { Home } from "./home";

export const metadata: Metadata = { title: "Anime rankings" };

const landing = forLanding(catalog as unknown as Record<string, SavedCategory>);

export default async function Page() {
  if (!HAS_ACCOUNTS) return <BoardPage listed={SHOWS} start={START} />;
  // The cookie only picks which page comes first. It doesn't prove who anyone is.
  const isVisitor = !getSessionCookie(await headers());
  return <Home listed={SHOWS} start={START} landing={landing} isVisitor={isVisitor} />;
}
