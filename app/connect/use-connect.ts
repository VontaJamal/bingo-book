import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Tie } from "../../lib/connection";
import { syncNow } from "../account";
import type { ConnectReply, ConnectRequest } from "../api/connect/types";
import { useBusy } from "../click-feedback";

/** Connects with someone, or stops. The page catches up by itself, and so does the count in the menu. */
export function useConnect(handle: string) {
  const router = useRouter();
  const [tie, setTie] = useState<Tie | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isLoading, startLoading] = useTransition();
  const [hasFailed, setHasFailed] = useState(false);
  const isBusy = isSending || isLoading;
  useBusy(isBusy);

  const send = async (isOn: boolean) => {
    setIsSending(true);
    setHasFailed(false);
    const response = await fetch("/api/connect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ handle, isOn } satisfies ConnectRequest) }).catch(() => null);
    if (response?.ok) {
      setTie(((await response.json()) as ConnectReply).tie);
      startLoading(() => router.refresh());
      void syncNow();
    } else {
      setHasFailed(true);
    }
    setIsSending(false);
  };

  /** What they just made of it, before the page knows. */
  return { tie, isBusy, hasFailed, send };
}
