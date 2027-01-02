import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ClubRequest } from "../../lib/club";
import type { Refusal } from "../../lib/server/club";
import { ADVICE } from "../../lib/words";
import { syncNow } from "../account";

const REASONS: Record<Refusal, string> = {
  ...ADVICE,
  gone: "This club isn’t there anymore, or you’re not in it.",
  full: "This club is full.",
  busy: "A lot of people are waiting for this club. Try again later.",
  "too-many": "That’s the most you can have. Drop one first.",
  "they-have-too-many": "They’re in as many clubs as someone can be in, so they have to leave one first.",
  held: "Your profile has to be approved before you can be in a club.",
  "no-name": "Pick your name first.",
  "grown-only": "Public clubs are only for people we know are 18 or older.",
  "has-teen": "Everyone in a public club has to be 18 or older. Someone in this one isn’t, or never said when they were born, so it stays private.",
  "too-small": "There are already more people in the club than that.",
  "not-host": "Only the Club Kage can do that.",
  "has-takes": "Someone already wrote a take on this show, so you can’t swap it. Pick the next show instead.",
  "not-picking": "The club isn’t picking a new show right now.",
  "not-graded": "Grade the show first.",
  "no-show": "That show can’t be looked up right now. Try again, or pick another one.",
  "taken-down": "The Club Kage took your take down, so you can’t write another one for this show.",
};
const FAILED = "That didn’t save. Try again.";

/** Changes a club, then shows the page the way it is now. What `change` returns is the club's id, null after leaving or ending it, or undefined when it didn't work. */
export function useChange() {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const [problem, setProblem] = useState("");

  const change = async (ask: ClubRequest): Promise<string | null | undefined> => {
    setIsSending(true);
    setProblem("");
    try {
      const response = await fetch("/api/club", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ask) });
      if (response.status === 409) {
        setProblem(REASONS[((await response.json()) as { refused: Refusal }).refused] ?? FAILED);
        return undefined;
      }
      if (!response.ok) {
        setProblem(response.status === 401 ? "You’re signed out. Sign in and try again." : response.status === 429 ? "That’s a lot at once. Try again in a minute." : FAILED);
        return undefined;
      }
      const { club } = (await response.json()) as { club: string | null };
      if (ask.do === "answer" || ask.do === "leave" || ask.do === "end") void syncNow(); // The number in the menu depends on it.
      if (club) startRefresh(() => router.refresh());
      return club;
    } catch {
      setProblem(FAILED);
      return undefined;
    } finally {
      setIsSending(false);
    }
  };
  return { change, isBusy: isSending || isRefreshing, problem };
}
