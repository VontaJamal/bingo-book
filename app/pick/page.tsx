import "@fontsource/anton/latin.css";
import "@fontsource-variable/m-plus-2";
import type { Metadata } from "next";
import { SHOWS, START } from "../../lib/shows";
import { Picker } from "./picker";

export const metadata: Metadata = {
  title: "What have you seen?",
  description: "Tap every anime you've watched.",
};

export default function Page() {
  return <Picker listed={SHOWS} start={START} />;
}
