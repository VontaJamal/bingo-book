"use client";

import { useState } from "react";
import { authClient } from "../auth-client";
import { useBusy } from "../click-feedback";
import { PROVIDERS, type Way } from "../sign-in/providers";

const FAILED = "That didn’t connect. Try again.";
const REASONS: Record<string, string> = {
  account_already_linked_to_different_user: "That one already opens another account here.",
  access_denied: "You stopped before it was connected. Try again when you’re ready.",
  unable_to_link_account: "That didn’t connect. Check that your email address is confirmed there, then try again.",
  user_cancelled_authorize: "You stopped before it was connected. Try again when you’re ready.",
};

export interface Connection { way: Way; isConnected: boolean }

/** Which other sign-ins open this account. They can have a different address. */
export function Connections({ ways, error }: { ways: Connection[]; error: string | undefined }) {
  const [isBusy, setIsBusy] = useState(false);
  useBusy(isBusy);
  const [problem, setProblem] = useState(error ? REASONS[error] ?? FAILED : "");

  const connect = async (provider: Way) => {
    setIsBusy(true);
    setProblem("");
    const result = await authClient.linkSocial({ provider, callbackURL: "/settings", errorCallbackURL: "/settings" }).catch(() => null);
    // When it works, the browser is already on its way to the other site.
    if (result && !result.error) return;
    setIsBusy(false);
    setProblem(FAILED);
  };

  return (
    <section aria-labelledby="ways" className="ways">
      <h2 id="ways">Ways to sign in</h2>
      <ul>
        {PROVIDERS.flatMap(({ way, name, mark }) => {
          const connection = ways.find((one) => one.way === way);
          if (!connection) return [];
          return (
            <li key={way}>
              {connection.isConnected
                ? <span>{mark}{name} is connected</span>
                : <button type="button" className="site-button" disabled={isBusy} onClick={() => void connect(way)}>{mark}Connect {name}</button>}
            </li>
          );
        })}
      </ul>
      <p className="problem" role="alert">{problem}</p>
    </section>
  );
}
