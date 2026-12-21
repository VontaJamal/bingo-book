import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountSync } from "./account";

export const metadata: Metadata = {
  title: "Anime rankings",
  description: "Grade every anime you've seen, put four on your Mt. Rushmore, and find what to watch next.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      {/* Browser extensions add attributes here before React starts. This hides that, and only on this tag. */}
      <body className="antialiased" suppressHydrationWarning><AccountSync />{children}</body>
    </html>
  );
}
