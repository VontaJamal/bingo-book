"use client";

import { animate, stagger } from "animejs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { HAS_ACCOUNTS } from "../lib/site";
import { useAccount } from "./account";
import { AccountMenu } from "./account-menu";
import { calm } from "./board/calm";
import { SearchButton } from "./search/search-button";

const PAGES = [
  { href: "/discover", name: "Discover" },
  { href: "/news", name: "News" },
  { href: "/watch", name: "Watch list" },
  // Without accounts there's nobody to find.
  ...(HAS_ACCOUNTS ? [{ href: "/village", name: "Village" }] : []),
];

/** The menu. On a phone it opens over the whole screen, because the words don't fit side by side. */
export function SiteNav() {
  const here = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const { status, isMember } = useAccount();
  // Visitors don't get this menu on the main address, and "/me" sends them away.
  const isForMembers = here === "/" || here === "/me";
  // Until it's known who this is, it's the menu for visitors. For a member, globals.css hides what isn't for them.
  const isVisitor = HAS_ACCOUNTS && !isMember && (status === "out" || (status === "loading" && !isForMembers));
  // The main address is the landing page for visitors, and the rankings for everyone else.
  const first = isVisitor
    ? [{ href: "/", name: "Home", className: "visitor" }, { href: "/rankings", name: "Rankings" }]
    : [{ href: here === "/rankings" ? here : "/", name: "Rankings" }];
  const links = [...first, ...PAGES].map(({ href, name, className }: { href: string; name: string; className?: string }) => (
    <Link key={name} href={href} className={className} aria-current={here === href ? "page" : undefined} onClick={() => menu.current?.close()}>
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
      <nav aria-label="Site">{links}</nav>
      <button type="button" onClick={open}><span>Menu</span></button>
      <dialog ref={menu} aria-label="Menu">
        <button type="button" onClick={() => menu.current?.close()}><span>Close</span></button>
        <nav aria-label="Site">{links}</nav>
      </dialog>
      <SearchButton />
      <AccountMenu isForMembers={isForMembers} />
    </header>
  );
}
