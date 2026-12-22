import { redirect } from "next/navigation";

/** Adding seen shows had its own page once. Old links to it go on working. */
export default function Page() {
  redirect("/discover?mark=seen");
}
