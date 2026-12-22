"use client";

import { type ReactNode, useEffect, useState } from "react";
import type { Board } from "../lib/board";
import { hasSomething } from "../lib/landing";
import type { Show } from "../lib/shows";
import { useAccount } from "./account";
import { BoardPage } from "./board/board";
import { Landing } from "./landing/landing";
import { rememberList } from "./has-list";
import { readSaved } from "./saved";
import type { ComponentProps } from "react";

interface Props {
  listed: Show[];
  start: Board;
  landing: ComponentProps<typeof Landing>;
  /** The server's guess, from cookies: nobody signed in, and nothing saved here. */
  isVisitor: boolean;
}

/** The main address: rankings for anyone who has some, and the landing page for everyone else. */
export function Home({ listed, start, landing, isVisitor }: Props): ReactNode {
  const { status, isMember } = useAccount();
  const [isLanding, setIsLanding] = useState(isVisitor);

  // Only this browser knows what's saved in it. What someone picks on the landing page doesn't move them off it.
  useEffect(() => {
    const isKnown = isMember || hasSomething(readSaved());
    if (isKnown) {
      setIsLanding(false);
      rememberList(true);
    } else if (status === "out") {
      setIsLanding(true);
      rememberList(false);
    }
  }, [status, isMember]);

  const enter = () => {
    rememberList(true);
    setIsLanding(false);
    scrollTo({ top: 0, behavior: "instant" });
  };

  return isLanding ? <Landing {...landing} onEnter={enter} /> : <BoardPage listed={listed} start={start} />;
}
