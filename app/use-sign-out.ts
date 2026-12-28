import { useState } from "react";
import { signOut } from "./account";
import { useBusy } from "./click-feedback";

export const STUCK = "You’re still signed in, because your last changes haven’t reached your account. Check your connection and try again.";

export function useSignOut() {
  const [isLeaving, setIsLeaving] = useState(false);
  const [isStuck, setIsStuck] = useState(false);
  useBusy(isLeaving);

  const leave = async () => {
    setIsLeaving(true);
    setIsStuck(false);
    if (await signOut()) return location.assign("/");
    setIsLeaving(false);
    setIsStuck(true);
  };

  return { leave: () => void leave(), isLeaving, isStuck };
}
