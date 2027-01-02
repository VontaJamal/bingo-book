"use client";

import { useEffect, useSyncExternalStore } from "react";
import { joinList } from "../lib/board";
import { isSame, merge, NOTHING, type Saved } from "../lib/saved-data";
import { HAS_ACCOUNTS } from "../lib/site";
import type { ProfileReply, ProfileRequest } from "./api/profile/types";
import type { AccountReply, SaveRequest } from "./api/saved/types";
import { readSaved, whenSaved, write } from "./saved";

/** Whose copy is in this browser, and what the server had when they last matched. */
interface Kept {
  id: string;
  name: string;
  email: string;
  isOwner: boolean;
  waiting: number;
  reports: number;
  profile: ProfileReply | null;
  isTeen: boolean;
  asks: number;
  clubAsks: number;
  base: Saved;
  version: number;
}

export interface Account {
  /** "out" is a visitor, or someone whose sign-in ran out. */
  status: "loading" | "in" | "out";
  name: string;
  email: string;
  isOwner: boolean;
  /** For the owner of the site: how many new accounts wait for a yes. */
  waiting: number;
  /** For the owner of the site: how many reports there are to look at. */
  reports: number;
  /** How other people see them. Null until they pick a name. */
  profile: ProfileReply | null;
  /** Too young for the Village. */
  isTeen: boolean;
  /** How many people want to connect and wait for an answer. */
  asks: number;
  /** How many people want to join the clubs they run. */
  clubAsks: number;
  /** Signed in, as far as this browser knows before the server answers. */
  isMember: boolean;
  /** The last try to reach the account didn't work. It's tried again by itself. */
  isBehind: boolean;
}

const KEY = "account";
const NOBODY: Account = { status: "loading", name: "", email: "", isOwner: false, waiting: 0, reports: 0, profile: null, isTeen: false, asks: 0, clubAsks: 0, isMember: false, isBehind: false };

const listeners = new Set<() => void>();
let status: Account["status"] = "loading";
let isBehind = false;
let shown = NOBODY;

function readKept(): Kept | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Kept | null;
  } catch {
    return null;
  }
}

function keep(kept: Kept | null) {
  if (kept) localStorage.setItem(KEY, JSON.stringify(kept));
  else localStorage.removeItem(KEY);
  tell();
}

function tell() {
  const kept = readKept();
  const next: Account = {
    status,
    isBehind,
    name: kept?.name ?? "",
    email: kept?.email ?? "",
    isOwner: kept?.isOwner ?? false,
    waiting: kept?.waiting ?? 0,
    reports: kept?.reports ?? 0,
    profile: kept?.profile ?? null,
    isTeen: kept?.isTeen ?? false,
    asks: kept?.asks ?? 0,
    clubAsks: kept?.clubAsks ?? 0,
    isMember: !!kept && status !== "out",
  };
  document.documentElement.toggleAttribute("data-member", next.isMember);
  if (isSame(next, shown)) return;
  shown = next;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export const useAccount = (): Account => useSyncExternalStore(subscribe, () => shown, () => NOBODY);

const ask = (body?: SaveRequest) =>
  fetch("/api/saved", body ? { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});

/** Brings what the server has together with what's here. Returns who it belongs to now. */
function takeIn({ user, isOwner, waiting, reports, profile, isTeen, asks, clubAsks, saved, version, start }: AccountReply): Kept {
  const before = readKept();
  // Someone else's copy stays theirs: the next person on this computer doesn't get it.
  const here = before && before.id !== user.id ? NOTHING : readSaved();
  const next = before?.id === user.id
    ? merge(before.base, here, saved)
    : merge<Saved>(null, saved, here); // The first time here: the account wins, and what they did before joins it.
  // `start` only comes until the owner of the list has saved a board.
  write(start && before?.id !== user.id ? { ...next, board: joinList(start, here.board) } : next);
  const kept: Kept = { ...user, isOwner, waiting, reports, profile, isTeen, asks, clubAsks, base: saved, version };
  keep(kept);
  return kept;
}

/**
 * The server doesn't know this browser anymore. If the account has everything that's here,
 * it leaves with them, the same as signing out. Anything the account never got stays.
 */
function runOut() {
  status = "out";
  const kept = readKept();
  if (!kept || !isSame(readSaved(), kept.base)) return;
  write(NOTHING);
  keep(null);
}

/** Empties this browser for a visitor. An account it was used with before keeps everything it has. */
export function startOver() {
  if (status === "in") return;
  keep(null);
  write(NOTHING);
}

/** Sends what's here until the server has all of it. Someone can keep changing things meanwhile. */
async function send(kept: Kept): Promise<void> {
  for (;;) {
    const saved = readSaved();
    if (isSame(saved, kept.base)) return;
    const response = await ask({ saved, version: kept.version });
    if (response.ok) {
      const { version } = (await response.json()) as { version: number };
      kept = { ...kept, base: saved, version };
      keep(kept);
    } else if (response.status === 409) {
      kept = takeIn((await response.json()) as AccountReply);
    } else if (response.status === 401) {
      runOut();
      return;
    } else {
      throw new Error(`The account answered ${response.status}`);
    }
  }
}

async function sync() {
  const response = await ask();
  if (response.status === 401) {
    runOut();
    return;
  }
  if (!response.ok) throw new Error(`The account answered ${response.status}`);
  const kept = takeIn((await response.json()) as AccountReply);
  status = "in";
  tell();
  await send(kept);
}

let turn: Promise<unknown> = Promise.resolve();

/** One at a time, so two answers can't cross. Says whether it worked. */
function inTurn(job: () => Promise<void>): Promise<boolean> {
  const done = turn.then(job).then(() => true, () => false).then((worked) => {
    isBehind = !worked;
    tell();
    return worked;
  });
  turn = done;
  return done;
}

export const syncNow = () => inTurn(sync);

/** Changes the name other people see, or who can see and find the profile. Says whether it worked. */
export async function changeProfile(body: ProfileRequest): Promise<boolean> {
  let isSaved = false;
  await inTurn(async () => {
    const response = await fetch("/api/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const kept = readKept();
    if (!response.ok || !kept) return;
    keep({ ...kept, profile: (await response.json()) as ProfileReply });
    isSaved = true;
  });
  return isSaved;
}

/** Signs out and clears this browser, once everything is safely in the account. */
export async function signOut(): Promise<boolean> {
  if (!(await syncNow())) return false;
  return inTurn(async () => {
    const response = await fetch("/api/auth/sign-out", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    if (!response.ok) throw new Error(`Signing out answered ${response.status}`);
    status = "out";
    write(NOTHING);
    keep(null);
  });
}

/** Keeps this browser and the account the same, on every page. */
export function AccountSync() {
  useEffect(() => {
    if (!HAS_ACCOUNTS) return;
    tell(); // Shows whose copy this is before the server answers.
    void syncNow();

    let timer: ReturnType<typeof setTimeout>;
    whenSaved(() => {
      if (status !== "in") return;
      clearTimeout(timer);
      timer = setTimeout(() => void inTurn(async () => {
        const kept = readKept();
        if (kept) await send(kept);
      }), 600);
    });
    // Another device may have saved since this page was last looked at.
    const whenSeen = () => { if (document.visibilityState === "visible") void syncNow(); };
    const whenKeptElsewhere = (event: StorageEvent) => { if (event.key === KEY) tell(); };
    const again = setInterval(() => { if (isBehind) void syncNow(); }, 30_000);
    document.addEventListener("visibilitychange", whenSeen);
    addEventListener("online", whenSeen);
    addEventListener("storage", whenKeptElsewhere);
    return () => {
      clearTimeout(timer);
      clearInterval(again);
      whenSaved(() => {});
      document.removeEventListener("visibilitychange", whenSeen);
      removeEventListener("online", whenSeen);
      removeEventListener("storage", whenKeptElsewhere);
    };
  }, []);
  return null;
}
