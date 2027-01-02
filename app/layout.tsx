import "./globals.css";
import type { Metadata, Viewport } from "next";
import { type ReactNode, Suspense } from "react";
import { preconnect, preload } from "react-dom";
import { firstLook } from "../lib/first-look";
import { DESCRIPTION, HAS_ACCOUNTS, SITE_NAME, tabTitle } from "../lib/site";
import { AccentLook } from "./accent";
import { AccountSync } from "./account";
import { ClickFeedback } from "./click-feedback";
import { FIRST_FONTS } from "./fonts";
import { FranchiseNote } from "./franchise-tag";
import { PageChange } from "./page-change";
import { IntoLook } from "./side";
import { SiteFooter } from "./site-footer";
import { LastPage } from "./way-back";

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: tabTitle("%s") },
  description: DESCRIPTION,
  // Under the icon on an iPhone's home screen. Without it, that's the title of the page someone was on.
  other: { "apple-mobile-web-app-title": SITE_NAME },
};

export const viewport: Viewport = { colorScheme: "dark", themeColor: "#f3f1ea" };

export default function RootLayout({ children }: { children: ReactNode }) {
  preconnect("https://s4.anilist.co"); // every cover comes from here
  for (const font of FIRST_FONTS) preload(font, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    // Named here so that React keeps the whole page in the transition, not just the slash.
    // The script below adds attributes to this tag before React starts.
    <html lang="en" style={{ viewTransitionName: "root" }} suppressHydrationWarning>
      {/* Browser extensions add attributes here before React starts. This hides that, and only on this tag. */}
      <body className="antialiased" suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: firstLook(HAS_ACCOUNTS) }} />
        <AccentLook />
        <IntoLook />
        <AccountSync />
        {children}
        <SiteFooter />
        <FranchiseNote />
        <PageChange />
        {/* The address is only known in the browser. */}
        <Suspense><ClickFeedback /><LastPage /></Suspense>
      </body>
    </html>
  );
}
