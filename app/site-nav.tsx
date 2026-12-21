"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HAS_ACCOUNTS } from "../lib/site";
import { useAccount } from "./account";

const PAGES = [
  { href: "/", name: "Rankings" },
  { href: "/pick", name: "Add seen" },
  { href: "/discover", name: "Discover" },
  { href: "/watch", name: "Watch list" },
];

export function SiteNav() {
  const here = usePathname();
  const { status, isMember } = useAccount();
  const mine = isMember ? { href: "/me", name: "Profile" } : { href: "/sign-in", name: "Sign in" };
  return (
    <nav className="site-nav" aria-label="Site">
      {PAGES.map(({ href, name }) => (
        <Link key={href} href={href} aria-current={here === href ? "page" : undefined}>{name}</Link>
      ))}
      {HAS_ACCOUNTS && (isMember || status === "out") && (
        <Link className="mine" href={mine.href} aria-current={here === mine.href ? "page" : undefined}>{mine.name}</Link>
      )}
    </nav>
  );
}
