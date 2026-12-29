"use client";

import { animate, stagger } from "animejs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { HAS_ACCOUNTS } from "../lib/site";
import { useAccount } from "./account";
import { AccountMenu } from "./account-menu";
import { calm } from "./board/calm";
import { Brand } from "./brand";
import { SearchButton } from "./search/search-button";

/** In the order people use them: find a show, grade it, see what's next, then the people. News is last. */
const pages = (rankings: string) => [
  { href: "/discover", name: "Discover" },
  { href: rankings, name: "Rankings" },
  { href: "/watch", name: "Watch list" },
  // Without accounts there's nobody to find.
  ...(HAS_ACCOUNTS ? [{ href: "/village", name: "Village" }] : []),
  { href: "/news", name: "News" },
];

/** The menu. On a phone it opens over the whole screen, because the words don't fit side by side. */
export function SiteNav() {
  const here = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const { status, isMember } = useAccount();
  // Visitors don't get this menu on the main address, and "/me" sends them away.
  const isForMembers = here === "/" || here === "/me";
  // Until it's known who this is, it's the menu for visitors.
  const isVisitor = HAS_ACCOUNTS && !isMember && (status === "out" || (status === "loading" && !isForMembers));
  // The main address is the landing page for visitors, and the rankings for everyone else.
  const rankings = isVisitor || here === "/rankings" ? "/rankings" : "/";
  const links = pages(rankings).map(({ href, name }) => (
    <Link key={name} href={href} aria-current={here === href ? "page" : undefined} onClick={() => menu.current?.close()}>
      <span>{name}</span>
    </Link>
  ));

  const open = () => {
    menu.current?.showModal();
    const words = menu.current?.querySelectorAll("a");
    if (words && !calm()) animate(words, { x: ["-110%", "0%"], delay: stagger(45), duration: 340, ease: "outExpo" });
  };

  return (
    <header className="site-nav" data-mine={HAS_ACCOUNTS || undefined}>
      <Brand />
      <nav aria-label="Site">{links}</nav>
      <SearchButton />
      <AccountMenu isForMembers={isForMembers} />
      <button type="button" className="open" onClick={open}><span>Menu</span></button>
      <dialog ref={menu} aria-label="Menu">
        <button type="button" onClick={() => menu.current?.close()}><span>Close</span></button>
        <nav aria-label="Site">{links}</nav>
      </dialog>
    </header>
  );
}
