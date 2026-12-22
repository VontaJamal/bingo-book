import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountSync } from "./account";
import "./fonts";
import { PageChange } from "./page-change";

export const metadata: Metadata = {
  title: "Anime rankings",
  description: "Grade every anime you've seen, put four on your Mt. Rushmore, and find what to watch next.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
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
