"use client";

import { type FormEvent, useState } from "react";
import { authClient } from "../auth-client";
import { SiteNav } from "../site-nav";
import { PROVIDERS, type Way } from "./providers";

const FAILED = "That didn’t work. Try again, or pick another way to sign in.";
/** Better Auth's names for what went wrong at Google, Apple or Facebook. */
const REASONS: Record<string, string> = {
  account_not_linked: "You already have an account with that email. Sign in the way you did the first time.",
  email_not_found: "That account didn’t share an email address, and an account here needs one. Pick another way to sign in.",
  not_invited: "This site is only open to invited people for now.",
  code_not_sent: "We can’t email that address yet. Pick another way to sign in.",
  access_denied: "You stopped before signing in. Try again when you’re ready.",
};

/** `home` is where they go once they're in: their profile, or the club they were invited to. */
export function SignIn({ ways, error, home }: { ways: Record<Way | "email", boolean>; error?: string | undefined; home: string }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState(error ? REASONS[error] ?? FAILED : "");
  const providers = PROVIDERS.filter(({ way }) => ways[way]);

  /** Runs one step, and says what went wrong when it doesn't work. */
  const attempt = async (step: () => Promise<{ error: { status: number; code?: string } | null }>, whenWrong: string) => {
    setIsBusy(true);
    setProblem("");
    const failure = await step().then((result) => result.error, () => ({ status: 0, code: undefined }));
    setIsBusy(false);
    if (failure) setProblem(failure.status === 429 ? "Too many tries. Wait a while, then try again." : REASONS[failure.code ?? ""] ?? whenWrong);
    return !failure;
  };

  const goTo = (provider: Way) =>
    attempt(() => authClient.signIn.social({ provider, callbackURL: home, errorCallbackURL: "/sign-in" }), FAILED);

  const send = async () => {
    const to = email.trim();
    const isSent = await attempt(() => authClient.emailOtp.sendVerificationOtp({ email: to, type: "sign-in" }), "The code didn’t send. Check the address and try again.");
    if (!isSent) return;
    setCode("");
    setSentTo(to);
  };

  const enter = async () => {
    const isIn = await attempt(
      () => authClient.signIn.emailOtp({ email: sentTo, otp: code.trim() }),
      "That code isn’t right, or it ran out. Check it, or get a new one.",
    );
    // A full load, so the account and this browser's list come together from the start.
    if (isIn) location.assign(home);
  };

  const submit = (step: () => Promise<void>) => (event: FormEvent) => {
    event.preventDefault();
    void step();
  };

  return (
    <div className="manga">
      <SiteNav />
      <main className="sign-in">
        <h1>{sentTo ? "Check your email" : "Sign in"}</h1>
        {sentTo ? (
          <form onSubmit={submit(enter)}>
            <label>
              The 6 numbers we sent to {sentTo}
              <input
                key="code"
                className="code"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                required
              />
            </label>
            <button type="submit" className="go" disabled={isBusy || code.length < 6}>Sign in</button>
            <div className="others">
              <button type="button" className="quiet" disabled={isBusy} onClick={() => void send()}>Send a new code</button>
              <button type="button" className="quiet" onClick={() => { setSentTo(""); setProblem(""); }}>Use another way</button>
            </div>
          </form>
        ) : (
          <>
            <p>Your rankings and watch list come with you, on every device.</p>
            {providers.map(({ way, name, mark }) => (
              <button key={way} type="button" className="provider site-button" disabled={isBusy} onClick={() => void goTo(way)}>{mark}Continue with {name}</button>
            ))}
            {ways.email && (
              <form onSubmit={submit(send)} data-after={providers.length > 0 || undefined}>
                <label>
                  {providers.length > 0 ? "Or use your email" : "Your email"}
                  <input key="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
                </label>
                <button type="submit" className="go" disabled={isBusy}>Email me a code</button>
              </form>
            )}
          </>
        )}
        <p className="problem" role="alert">{problem}</p>
      </main>
    </div>
  );
}
