import "@fontsource-variable/m-plus-2";
import type { Metadata } from "next";
import { SITE_NAME } from "../../lib/site";
import { Picker } from "./picker";

export const metadata: Metadata = {
  title: `What have you seen? | ${SITE_NAME}`,
  description: "Tap every anime you've watched.",
};

export default function Page() {
  return <Picker />;
}
