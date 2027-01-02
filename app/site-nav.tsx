"use client";

import { animate, stagger } from "animejs";
import Link from "next/link";
import { useRef } from "react";
import { HAS_ACCOUNTS } from "../lib/site";
import { useAccount } from "./account";
import { AccountMenu } from "./account-menu";
import { calm } from "./board/calm";
import { Brand } from "./brand";
import { ListName, useInto } from "./side";
import { SearchButton } from "./search/search-button";
import { useHere } from "./use-here";

/** In the order people use them: find a show, grade it, see what's next, then the people. News is last. */
const pages = (rankings: string, isManga: boolean, isBoth: boolean) => [
  { href: isManga ? "/manga/discover" : "/discover", name: "Discover" },
  { href: rankings, name: "Rankings" },
  { href: isManga && !isBoth ? "/manga/list" : "/watch", name: "List" },
  // Clubs are for both, and the rest is about anime. manga.css hides `for-anime` from someone who's only into manga.
  // Without accounts there's nobody to watch with, and nobody to find.
  ...(HAS_ACCOUNTS ? [{ href: "/club", name: "Clubs" }, { href: "/village", name: "Village" }] : []),
  { href: "/news", name: "News" },
];

/** These are about anime for anyone who opens them. */
const ANIME_PAGES: ReadonlySet<string> = new Set(["/", "/rankings", "/discover", "/anime", "/watch", "/grade"]);

/** What the menu and the footer lead to, for the side of the site someone is on. */
export function usePages() {
  const here = useHere();
  const { status, isMember } = useAccount();
  const into = useInto();
  const isManga = here.startsWith("/manga") || (into === "manga" && !ANIME_PAGES.has(here));
  // Visitors don't get this menu on the main address, and "/me", "/settings" and "/village/yours" send them away.
  const isForMembers = here === "/" || here === "/me" || here === "/settings" || here === "/village/yours";
  // Until it's known who this is, it's the menu for visitors.
  const isVisitor = HAS_ACCOUNTS && !isMember && (status === "out" || (status === "loading" && !isForMembers));
  // The main address is the landing page for visitors, and the rankings for everyone else.
  const rankings = isManga && into !== "both" ? "/manga" : isVisitor || here === "/rankings" ? "/rankings" : "/";
  const links = pages(rankings, isManga, into === "both").map(({ href, name }) => ({
    href, name,
    className: name === "Rankings" || name === "Discover" || name === "List" || name === "Clubs" ? undefined : "for-anime",
    says: name === "List" ? <ListName side={isManga ? "manga" : "anime"} /> : name,
  }));
  return { links, isManga, isForMembers, home: into === "manga" ? { href: "/manga" } : {} };
}

/** The menu. On a phone it opens over the whole screen, because the words don't fit side by side. */
export function SiteNav() {
  const here = useHere();
  const menu = useRef<HTMLDialogElement>(null);
  const { clubAsks, isMember } = useAccount();
  const { links: all, isManga, isForMembers, home } = usePages();
  const asks = clubAsks > 0 && <b className="asks">{clubAsks}<span className="sr-only">{clubAsks === 1 ? " person wants" : " people want"} to join your club</span></b>;
  const links = all.map(({ href, name, says, className }) => (
    <Link key={name} href={href} className={className} aria-current={here === href ? "page" : (href === "/club" || href === "/village") && here.startsWith(`${href}/`) ? true : undefined} onClick={() => menu.current?.close()}>
      <span>{says}{href === "/club" && asks}</span>
    </Link>
  ));

  const open = () => {
    menu.current?.showModal();
    const words = menu.current?.querySelectorAll("a");
    if (words && !calm()) animate(words, { x: ["-110%", "0%"], delay: stagger(45), duration: 340, ease: "outExpo" });
  };

  return (
    <header className="site-nav" data-mine={HAS_ACCOUNTS || undefined}>
      <Brand {...home} />
      <nav aria-label="Site">{links}</nav>
      <SearchButton side={isManga ? "manga" : "anime"} />
      <AccountMenu isForMembers={isForMembers} />
      <button type="button" className="open" onClick={open}><span>Menu{asks}</span></button>
      <dialog ref={menu} aria-label="Menu">
        <button type="button" onClick={() => menu.current?.close()}><span>Close</span></button>
        <nav aria-label="Site">
          {links}
          {/* On a computer, their name is always in sight. Here it's easy to miss beside this menu. */}
          {HAS_ACCOUNTS && isMember && <Link href="/me" aria-current={here === "/me" ? "page" : undefined} onClick={() => menu.current?.close()}><span>Profile</span></Link>}
        </nav>
      </dialog>
    </header>
  );
}
