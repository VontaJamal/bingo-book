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

const PAGES = [
  { href: "/discover", name: "Discover" },
  { href: "/news", name: "News" },
  { href: "/watch", name: "Watch list" },
  // Without accounts there's nobody to find, and nobody to watch with.
  ...(HAS_ACCOUNTS ? [{ href: "/village", name: "Village" }, { href: "/club", name: "Clubs" }] : []),
];

/** The menu. On a phone it opens over the whole screen, because the words don't fit side by side. */
export function SiteNav() {
  const here = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const { status, isMember, clubAsks } = useAccount();
  // Visitors don't get this menu on the main address, and "/me" sends them away.
  const isForMembers = here === "/" || here === "/me";
  // Until it's known who this is, it's the menu for visitors.
  const isVisitor = HAS_ACCOUNTS && !isMember && (status === "out" || (status === "loading" && !isForMembers));
  // The main address is the landing page for visitors, and the rankings for everyone else.
  const rankings = { href: isVisitor || here === "/rankings" ? "/rankings" : "/", name: "Rankings" };
  const asks = clubAsks > 0 && <b className="asks">{clubAsks}<span className="sr-only">{clubAsks === 1 ? " person wants" : " people want"} to join your club</span></b>;
  const links = [rankings, ...PAGES].map(({ href, name }) => (
    <Link key={name} href={href} aria-current={here === href ? "page" : href === "/club" && here.startsWith("/club/") ? true : undefined} onClick={() => menu.current?.close()}>
      <span>{name}{href === "/club" && asks}</span>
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
      <button type="button" className="open" onClick={open}><span>Menu{asks}</span></button>
      <dialog ref={menu} aria-label="Menu">
        <button type="button" onClick={() => menu.current?.close()}><span>Close</span></button>
        <nav aria-label="Site">{links}</nav>
      </dialog>
    </header>
  );
}
