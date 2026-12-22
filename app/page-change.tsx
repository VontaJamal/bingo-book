"use client";

import { usePathname } from "next/navigation";
import { ViewTransition } from "react";

/**
 * Cuts from one page to the next with a slanted slash. The slash is this element, and
 * having it change with the address is what makes React animate the navigation. The
 * motion is in globals.css. Browsers without view transitions just change the page.
 */
export function PageChange() {
  return (
    <ViewTransition key={usePathname()} name="slash" share="slash" enter="slash" exit="slash" default="none">
      <span className="slash" aria-hidden="true" />
    </ViewTransition>
  );
}
