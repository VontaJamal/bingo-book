import Link from "next/link";
import { LOGO } from "../lib/logo";
import { SITE_NAME } from "../lib/site";

/** The logo, at the left end of every menu. It leads home, and it stays red whatever color someone picks. The letters are drawn, so it doesn't wait for a font. */
export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="brand" aria-label={`${SITE_NAME}, home`}>
      <svg viewBox={Object.values(LOGO.box).join(" ")} aria-hidden="true">
        <path className="edge" d={LOGO.edge} />
        <path className="slab" d={LOGO.slab} />
        <path className="letters" d={LOGO.letters} />
      </svg>
    </Link>
  );
}
