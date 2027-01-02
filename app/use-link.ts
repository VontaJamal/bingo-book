import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useBusy } from "./click-feedback";

const FAILED = "That didn’t work. Try again.";

/** Changes a family or a friend link, then shows the page the way it is now. Undefined when it didn't work, and then `problem` says why. */
export function useLink<Ask, Done extends object, Refusal extends string>(api: string, reasons: Record<Refusal, string>) {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [isLoading, startLoading] = useTransition();
  const [problem, setProblem] = useState("");
  const isBusy = isSending || isLoading;
  useBusy(isBusy);

  const change = async (ask: Ask): Promise<Done | undefined> => {
    setIsSending(true);
    setProblem("");
    try {
      const response = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ask) });
      if (!response.ok && response.status !== 409) {
        setProblem(response.status === 401 ? "You’re signed out. Sign in and try again." : response.status === 429 ? "That’s a lot of tries. Wait a minute, then try again." : FAILED);
        return undefined;
      }
      const reply = (await response.json()) as Done | { refused: Refusal };
      if ("refused" in reply) setProblem(reasons[reply.refused]);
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
