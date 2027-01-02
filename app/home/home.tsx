"use client";

import { type ComponentProps, type ReactNode, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Board } from "../../lib/board";
import type { Show } from "../../lib/shows";
import { useAccount } from "../account";
import { BoardPage } from "../board/board";
import { useInto } from "../side";
import { Landing } from "../landing/landing";

interface Props {
  listed: Show[];
  start: Board;
  landing: ComponentProps<typeof Landing>;
  /** The first guess, from a cookie: nobody signed in. */
  isVisitor: boolean;
}

/** The main address: rankings for people who are signed in, and the landing page for everyone else. */
export function Home({ listed, start, landing, isVisitor }: Props): ReactNode {
  const { status, isMember } = useAccount();
  const router = useRouter();
  const into = useInto();
  const [isLanding, setIsLanding] = useState(isVisitor);
  useLayoutEffect(() => {
    if (isMember) setIsLanding(false);
    else if (status === "out") setIsLanding(true);
  }, [status, isMember]);

  // Their rankings are on the other side. That also takes them there when they pick manga in the account menu.
  const isElsewhere = isMember && into === "manga";
  useLayoutEffect(() => {
    if (isElsewhere) router.replace("/manga", { transitionTypes: ["to-manga"] });
  }, [isElsewhere, router]);

  if (isElsewhere) return <div className="manga paper" />;
  return isLanding ? <Landing {...landing} /> : <BoardPage listed={listed} start={start} />;
}
