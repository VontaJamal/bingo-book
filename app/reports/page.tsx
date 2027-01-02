import "../fonts";
import "../board/board.css";
import "../profile/profile.css";
import "./reports.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HAS_ACCOUNTS, profileHref } from "../../lib/site";
import { Moderate } from "../blocked/moderate";
import { Day } from "../club/when";
import { SiteNav } from "../site-nav";
import { Settle } from "./settle";

export const metadata: Metadata = { title: "Reports", robots: { index: false } };
export const dynamic = "force-dynamic";

const ABOUT = { take: "What they wrote", person: "The person", club: "The club or its name" };

/** What people in clubs reported, for the owner of the site. Nobody else gets this page. */
export default async function Page() {
  if (!HAS_ACCOUNTS) notFound();
  const [{ auth, isOwner }, { allReports }, { standingOf }] = await Promise.all([import("../../lib/server/auth"), import("../../lib/server/reports"), import("../../lib/server/moderate")]);
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !isOwner(session.user)) notFound();
  const reports = await Promise.all((await allReports()).map(async (one) => ({ ...one, standing: one.handle ? await standingOf(one.handle) : null })));
  return (
    <div className="manga me">
      <SiteNav />
      <main>
        <header><h1>Reports</h1></header>
        {reports.length === 0 && <p>Nothing to look at. When someone in a club reports something, it’s here and you get an email.</p>}
        <ul className="reports">
          {reports.map(({ id, kind, why, text, at, by, name, handle, clubName, hasEnded, standing }) => (
            <li key={id}>
              <h2>{why}</h2>
              <p>{ABOUT[kind]}: {handle ? <Link href={profileHref(handle)}>{name}</Link> : name}{kind === "club" ? " runs" : " in"} “{clubName}”</p>
              {text && <blockquote>{text}</blockquote>}
              <p className="by">Reported by {by ?? "someone whose account is gone"}, <Day at={at} /></p>
              <Settle id={id} kind={kind} hasEnded={hasEnded} />
              {standing && <Moderate {...standing} />}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
