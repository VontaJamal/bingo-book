"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  { href: "/", name: "Rankings" },
  { href: "/pick", name: "Add seen" },
  { href: "/discover", name: "Discover" },
  { href: "/watch", name: "Watch list" },
];

export function SiteNav() {
  const here = usePathname();
  return (
    <nav className="site-nav" aria-label="Site">
      {PAGES.map(({ href, name }) => (
        <Link key={href} href={href} aria-current={here === href ? "page" : undefined}>{name}</Link>
      ))}
    </nav>
  );
}
