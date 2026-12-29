import "./ideas.css";
import Link from "next/link";
import { SiteNav } from "../../site-nav";
import { Flip } from "./flip";
import { MangaPage } from "./manga-page";
import { Select } from "./select";

const IDEAS = { 1: Flip, 2: MangaPage, 3: Select };

/** Three ways the page can look for someone without a club, to choose from. Not for the real site. */
export function Idea({ which, isIn }: { which: 1 | 2 | 3; isIn: boolean }) {
  const Body = IDEAS[which];
  return (
    <div className="manga village club">
      <SiteNav />
      <Body>
        <h1>Start an anime club</h1>
        <p className="lead">Watch the same show as your friends or family. Grade it, then see what everyone else said. Only people you let in can see it.</p>
        <p className="sign"><Link className="go" href={isIn ? "/club/new" : "/sign-in?to=/club/new"}>{isIn ? "Start a club" : "Sign in to start one"}</Link></p>
      </Body>
    </div>
  );
}
