"use client";

import { type FormEvent, type ReactNode, useState } from "react";
import { authClient } from "../auth-client";
import { SiteNav } from "../site-nav";

type Way = "google" | "apple" | "facebook";

const FAILED = "That didn’t work. Try again, or pick another way to sign in.";
/** Better Auth's names for what went wrong at Google, Apple or Facebook. */
const REASONS: Record<string, string> = {
  account_not_linked: "You already have an account with that email. Sign in the way you did the first time.",
  email_not_found: "That account didn’t share an email address, and an account here needs one. Pick another way to sign in.",
  not_invited: "This site is only open to invited people for now. If you hid your email address, share it and try again.",
  access_denied: "You stopped before signing in. Try again when you’re ready.",
};
const HOME = "/me";

function GoogleMark() {
  return (
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

function FacebookMark() {
  return (
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="12" fill="#1877F2" />
      <path fill="#fff" d="M16.671 15.469 17.203 12h-3.328V9.75c0-.949.465-1.875 1.956-1.875h1.513V4.922s-1.373-.234-2.686-.234c-2.741 0-4.533 1.661-4.533 4.668V12H7.078v3.469h3.047v8.385a12.09 12.09 0 0 0 3.75 0v-8.385z" />
    </svg>
  );
}

const PROVIDERS: { way: Way; name: string; mark: ReactNode }[] = [
  { way: "google", name: "Google", mark: <GoogleMark /> },
  { way: "apple", name: "Apple", mark: <AppleMark /> },
  { way: "facebook", name: "Facebook", mark: <FacebookMark /> },
];

export function SignIn({ ways, error }: { ways: Record<Way | "email", boolean>; error?: string }) {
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
    attempt(() => authClient.signIn.social({ provider, callbackURL: HOME, errorCallbackURL: "/sign-in" }), FAILED);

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
    if (isIn) location.assign(HOME);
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
