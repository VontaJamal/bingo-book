import Link from "next/link";
import { SITE_NAME } from "../lib/site";

/** The logo, at the left end of every menu. It leads home, and it stays red whatever color someone picks. The letters are drawn, so it doesn't wait for a font. */
export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="brand" aria-label={`${SITE_NAME}, home`}>
      <svg viewBox="-38.5 -132.5 545.3 167" aria-hidden="true">
        <path className="edge" d="M-10.5 -116.5L506.8 -122.5L484.8 34.5L-28.5 26.5Z" />
        <path className="slab" d="M-20.5 -126.5L496.8 -132.5L474.8 24.5L-38.5 16.5Z" />
        <path className="letters" d="M0 0 15.8 -100H35.6L29.2 -59.9L44.9 -100H65L46.6 -54.2L51.5 0H30.8L27.5 -48.4L19.9 0ZM57.1 0 82.6 -100H116.5L110.2 0H91.3L92.4 -16.1H80.4L76.6 0ZM84.3 -32.1H93.4L97.1 -83H96.2ZM137.1 0.9Q115.7 0.9 120.5 -29.8L127.3 -72.9Q131.7 -100.9 156.3 -100.9Q166.4 -100.9 171.2 -96.8Q175.9 -92.8 176.7 -85Q177.5 -77.2 175.8 -66H156.2L157.6 -74.9Q158.1 -78.1 157.6 -80.3Q157.1 -82.5 154.3 -82.5Q150.8 -82.5 149.3 -80.2Q147.9 -77.8 147.4 -75.1L139.8 -26.6Q139.1 -22.6 139.8 -20Q140.4 -17.5 143.5 -17.5Q146.7 -17.5 148.1 -20Q149.6 -22.6 150.2 -26.7L152.5 -41H147.2L149.9 -58.2H174.3L165.1 0H157.1L155 -8.4Q148.3 0.9 137.1 0.9ZM173.3 0 189.1 -100H229.1L226.1 -80.7H206.4L203.4 -61.2H222.2L219.2 -42.4H200.4L196.8 -19.5H217.7L214.7 0ZM235 0 238.5 -100.1H257.5L254.1 -32L271.4 -100.1H290.4L262.3 0ZM282.6 0 298.4 -100H317.7L301.9 0ZM309.9 0 325.7 -100H345.7L332.6 -17H353.2L350.5 0ZM358.5 0 374.3 -100H394.3L381.2 -17H401.7L399 0ZM407 0 422.8 -100H462.8L459.8 -80.7H440.1L437.1 -61.2H455.9L452.9 -42.4H434.1L430.5 -19.5H451.4L448.3 0Z" />
      </svg>
    </Link>
  );
}
