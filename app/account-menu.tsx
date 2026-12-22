"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { HAS_ACCOUNTS, profileHref } from "../lib/site";
import { type Account, useAccount } from "./account";
import { PrivateSwitch } from "./profile/private-switch";
import { STUCK, useSignOut } from "./use-sign-out";

const PANEL = "account-panel";

/** Nothing is there until it's known whether someone is signed in. */
export const hasAccountMenu = ({ status, isMember }: Pick<Account, "status" | "isMember">) => HAS_ACCOUNTS && (isMember || status === "out");

/** The right end of the menu: signing in, or everything about someone's own account. */
export function AccountMenu() {
  const here = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const { status, isMember, name, email, profile } = useAccount();
  const { leave, isLeaving, isStuck } = useSignOut();
  if (!hasAccountMenu({ status, isMember })) return null;

  if (!isMember) {
    return (
      <div className="mine">
        <Link href="/sign-in" aria-current={here === "/sign-in" ? "page" : undefined}><span>Sign in</span></Link>
      </div>
    );
  }

  const close = () => panel.current?.hidePopover();
  return (
    <div className="mine">
      <button type="button" className="who" popoverTarget={PANEL} aria-current={here === "/me" ? "page" : undefined}><span>Account</span></button>
      <div ref={panel} id={PANEL} className="account" popover="auto" role="group" aria-label="Your account">
        <p><strong>{profile?.name ?? name}</strong>{email}</p>
        <Link href="/me" onClick={close}>Your profile</Link>
        {profile && <Link href={profileHref(profile.handle)} onClick={close}>What other people see</Link>}
        {profile && <div><PrivateSwitch isPrivate={profile.isPrivate} /></div>}
        <button type="button" disabled={isLeaving} onClick={leave}>{isLeaving ? "Signing out…" : "Sign out"}</button>
        <p role="alert">{isStuck && STUCK}</p>
      </div>
    </div>
  );
}
