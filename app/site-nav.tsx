"use client";

import { animate, stagger } from "animejs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { HAS_ACCOUNTS } from "../lib/site";
import { useAccount } from "./account";
import { calm } from "./board/calm";

interface Page {
  href: string;
  name: string;
  className?: string;
}

const PAGES: Page[] = [
  { href: "/", name: "Rankings" },
  { href: "/pick", name: "Add seen" },
  { href: "/discover", name: "Discover" },
  { href: "/news", name: "News" },
  { href: "/watch", name: "Watch list" },
];

/** The menu. On a phone it opens over the whole screen, because the words don't fit side by side. */
export function SiteNav() {
  const here = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const { status, isMember } = useAccount();
  const mine: Page[] = !HAS_ACCOUNTS || (!isMember && status !== "out") ? []
    : [isMember ? { href: "/me", name: "Profile", className: "mine" } : { href: "/sign-in", name: "Sign in", className: "mine" }];
  const links = [...PAGES, ...mine].map(({ href, name, className }) => (
    <Link key={href} href={href} className={className} aria-current={here === href ? "page" : undefined} onClick={() => menu.current?.close()}>
      <span>{name}</span>
    </Link>
  ));

  const open = () => {
    menu.current?.showModal();
    const words = menu.current?.querySelectorAll("a");
    if (words && !calm()) animate(words, { x: ["-110%", "0%"], delay: stagger(45), duration: 340, ease: "outExpo" });
  };

  return (
    <header className="site-nav">
      <nav aria-label="Site">{links}</nav>
      <button type="button" onClick={open}><span>Menu</span></button>
      <dialog ref={menu} aria-label="Menu">
        <button type="button" onClick={() => menu.current?.close()}><span>Close</span></button>
        <nav aria-label="Site">{links}</nav>
      </dialog>
    </header>
  );
}
