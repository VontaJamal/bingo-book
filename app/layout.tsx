import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { preconnect, preload } from "react-dom";
import { AccountSync } from "./account";
import { FIRST_FONTS } from "./fonts";
import { PageChange } from "./page-change";

export const metadata: Metadata = {
  title: "Anime rankings",
  description: "Grade every anime you've seen, put four on your Mt. Rushmore, and find what to watch next.",
};

export const viewport: Viewport = { colorScheme: "dark", themeColor: "#f3f1ea" };

export default function RootLayout({ children }: { children: ReactNode }) {
  preconnect("https://s4.anilist.co"); // every cover comes from here
  for (const font of FIRST_FONTS) preload(font, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    // Named here so that React keeps the whole page in the transition, not just the slash.
    <html lang="en" style={{ viewTransitionName: "root" }}>
      {/* Browser extensions add attributes here before React starts. This hides that, and only on this tag. */}
      <body className="antialiased" suppressHydrationWarning>
        <AccountSync />
        {children}
        <PageChange />
      </body>
    </html>
  );
}
