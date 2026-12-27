import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ClubRequest } from "../../lib/club";
import type { Refusal } from "../../lib/server/club";

const REASONS: Record<Refusal, string> = {
  gone: "This club isn’t there anymore, or you’re not in it.",
  full: "This club is full.",
  "too-many": "That’s the most you can have. Drop one first.",
  "no-name": "Pick your name first.",
  "not-host": "Only the one who runs the club can do that.",
  "has-takes": "Someone already wrote a take on this show, so it stays until the meeting.",
  out: "You were taken out of this club. Only a new invite lets you back in.",
  "already-met": "This meeting already started. Pick the next show instead.",
};
const FAILED = "That didn’t save. Try again.";

/** Changes a club, then shows the page the way it is now. What `change` returns is the club's id, null after leaving it, or undefined when it didn't work. */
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
