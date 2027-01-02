import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { type FamilyReply, type FamilyRequest, MOST_KIDS, MOST_PARENTS, type Refusal } from "../../lib/family";
import { useBusy } from "../click-feedback";

const REASONS: Record<Refusal, string> = {
  "not for you": "This doesn’t work with your account.",
  "no name": "Pick your name first.",
  held: "Your profile has to be approved first.",
  gone: "That link was already used, or it ran out. It takes a new one.",
  already: "You can already see this profile.",
  "too many": `That’s the most there can be: ${MOST_PARENTS} parents for one person, and ${MOST_KIDS} kids for one parent.`,
  "wrong code": "Those aren’t the numbers. Check them again.",
};
const FAILED = "That didn’t work. Try again.";

/** Changes a family link, then shows the page the way it is now. Undefined when it didn't work, and then `problem` or `refused` says why. */
export function useFamily() {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [isLoading, startLoading] = useTransition();
  const [problem, setProblem] = useState("");
  const isBusy = isSending || isLoading;
  useBusy(isBusy);

  const change = async (ask: FamilyRequest): Promise<{ key?: string } | undefined> => {
    setIsSending(true);
    setProblem("");
    try {
      const response = await fetch("/api/family", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ask) });
      if (!response.ok && response.status !== 409) {
        setProblem(response.status === 401 ? "You’re signed out. Sign in and try again." : response.status === 429 ? "That’s a lot of tries. Wait a minute, then try again." : FAILED);
        return undefined;
      }
      const reply = (await response.json()) as FamilyReply;
      if ("refused" in reply) setProblem(REASONS[reply.refused]);
      // What's on the page may be old, also when it was refused.
      startLoading(() => router.refresh());
      return "refused" in reply ? undefined : reply;
    } catch {
      setProblem(FAILED);
      return undefined;
    } finally {
      setIsSending(false);
    }
  };
  return { change, isBusy, problem };
}
