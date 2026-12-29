import type { Metadata } from "next";
import { ReadingList } from "./reading-list";

export const metadata: Metadata = { title: "Reading list", description: "The manga you're reading, and what you want to read next." };

export default function Page() {
  return <ReadingList />;
}
