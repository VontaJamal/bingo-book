"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** The rankings used to be here. This sends old links on, along with the part after the #. */
export default function Page() {
  const router = useRouter();
  useEffect(() => router.replace(`/${location.hash}`), [router]);
  return null;
}
