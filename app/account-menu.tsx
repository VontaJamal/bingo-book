"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import type { Into } from "../lib/shelf";
import { HAS_ACCOUNTS, profileHref } from "../lib/site";
import { AccentPicker } from "./accent";
import { useAccount } from "./account";
import { VillageSwitch } from "./profile/switches";
import { useHere } from "./use-here";
import { IntoPicker } from "./side";
import { STUCK, useSignOut } from "./use-sign-out";

const PANEL = "account-panel";

interface Props {
  /** Only people with an account get here, so it doesn't offer to sign in while it isn't known who this is. */
  isForMembers?: boolean;
}

/** The right end of the menu: signing in, or everything about someone's own account. */
export function AccountMenu({ isForMembers = false }: Props) {
  const here = useHere();
  const router = useRouter();
  const panel = useRef<HTMLDivElement>(null);
  const { status, isMember, name, email, profile, isOwner, waiting, isTeen, asks } = useAccount();
  const { leave, isLeaving, isStuck } = useSignOut();
  if (!HAS_ACCOUNTS || (isForMembers && status === "loading" && !isMember)) return null;

  if (!isMember) {
    return (
      <div className="mine visitor">
        <Link href="/sign-in" aria-current={here === "/sign-in" ? "page" : undefined}><span>Sign in</span></Link>
      </div>
    );
  }

  /** To the side they picked, unless they're on it or it's a page about neither. */
  const go = (into: Into) => {
    const isOnManga = here.startsWith("/manga");
    if (into === "manga" && !isOnManga && here !== "/me") router.push("/manga", { transitionTypes: ["to-manga"] });
    if (into === "anime" && isOnManga) router.push("/", { transitionTypes: ["to-anime"] });
  };
  const close = () => panel.current?.hidePopover();
  return (
    <div className="mine">
      <button type="button" className="who" popoverTarget={PANEL} aria-current={here === "/me" ? "page" : undefined}><span>{profile ? <><span className="sr-only">Your account, </span><span className="mine-name">{profile.name}</span></> : "Account"}{asks > 0 && <b className="asks">{asks}<span className="sr-only">{asks === 1 ? " person wants" : " people want"} to connect</span></b>}</span></button>
      <div ref={panel} id={PANEL} className="account" popover="auto" role="group" aria-label="Your account">
        <p><strong>{profile?.name ?? name}</strong>{email}</p>
        {asks > 0 && <Link href="/me#villagers" onClick={close}>{asks === 1 ? "Someone wants" : `${asks} villagers want`} to connect</Link>}
        <Link href="/me" onClick={close}>Your profile</Link>
        {profile && !isTeen && <Link href={profileHref(profile.handle)} onClick={close}>What other people see</Link>}
        {profile && !isTeen && <div><VillageSwitch profile={profile} /></div>}
        {isOwner && <Link href="/blocked" onClick={close}>Blocked people{waiting > 0 && ` (${waiting} waiting)`}</Link>}
        <IntoPicker onPick={go} />
        <AccentPicker />
        <button type="button" disabled={isLeaving} onClick={leave}>{isLeaving ? "Signing out…" : "Sign out"}</button>
        <p role="alert">{isStuck && STUCK}</p>
      </div>
    </div>
  );
}
