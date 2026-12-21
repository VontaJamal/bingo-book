import "@fontsource/dela-gothic-one/latin-400.css";
import "@fontsource-variable/hanken-grotesk";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Indra's Bingo Book",
  description: "Every anime Indra has watched, graded, with a Mt. Rushmore of four at the top.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      {/* Browser extensions add attributes here before React starts. This hides that, and only on this tag. */}
      <body className="bg-page font-sans text-ink antialiased" suppressHydrationWarning>{children}</body>
    </html>
  );
}
