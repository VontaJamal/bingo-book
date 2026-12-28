"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import { type AgeAnswer, ageCookie, answerFor, YOUNGEST } from "../../lib/age";
import { readReturn } from "../../lib/club";
import { type LinkedCode, readLink } from "../../lib/sign-in-link";
import { authClient } from "../auth-client";
import { BornForm } from "../born-form";
import { useBusy } from "../click-feedback";
import { SiteNav } from "../site-nav";
import { PROVIDERS, type Way } from "./providers";

const FAILED = "That didn’t work. Try again, or pick another way to sign in.";
/** Better Auth's names for what went wrong at Google, Apple or Facebook. */
const REASONS: Record<string, string> = {
  account_not_linked: "You already have an account with that email. Sign in the way you did the first time.",
  email_not_found: "That account didn’t share an email address, and an account here needs one. Pick another way to sign in.",
  not_invited: "This site is only open to invited people for now.",
  code_not_sent: "The email didn’t go out. Pick another way to sign in, or try again later.",
  blocked: "This account is blocked, so it can’t sign in.",
  throwaway_email: "That’s a throwaway address. Use one you’ll keep, or another way to sign in.",
  age_unknown: "You’re new here, so there’s one question first.",
  access_denied: "You stopped before signing in. Try again when you’re ready.",
};
const HOME = "/me";
/** Which address this browser asked a link for. */
const ASKED_KEY = "sign-in-email";
/** Where the link in the email goes on to, because that opens a page of its own. */
const HOME_KEY = "sign-in-home";

interface Props {
  ways: Record<Way | "email", boolean>;
  /** This copy of the site can't send email, so codes are in its log. */
  logsCodes: boolean;
  error?: string | undefined;
  /** The club they came from, to go back to. */
  home: string | null;
  /** What this browser already said about their age. */
  age: AgeAnswer | null;
}

function takeHome(): string | null {
  try {
    const home = readReturn(localStorage.getItem(HOME_KEY));
    localStorage.removeItem(HOME_KEY);
    return home;
  } catch {
    return null; // Storage is off.
  }
}

export function SignIn({ ways, logsCodes, error, home, age }: Props) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [linked, setLinked] = useState<LinkedCode | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  useBusy(isBusy);
  const [problem, setProblem] = useState(error && !(error === "age_unknown" && age === "under") ? REASONS[error] ?? FAILED : "");
  /** What stands before the ways to sign in: their age, or that they're too young for a profile. Someone who has one skips it. */
  const [gate, setGate] = useState<"age" | "under" | null>(typeof age === "number" || (error && error !== "age_unknown") ? null : age ?? "age");
  const [said, setSaid] = useState(age);
  /** What was being signed in with when it turned out they're new. It goes on after the question. */
  const [paused, setPaused] = useState<LinkedCode | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const providers = PROVIDERS.filter(({ way }) => ways[way]);

  /** Runs one step, and says what went wrong when it doesn't work. */
  const attempt = async (step: () => Promise<{ error: { status: number; code?: string } | null }>, whenWrong: string) => {
    setIsBusy(true);
    setProblem("");
    const failure = await step().then((result) => result.error, () => ({ status: 0, code: undefined }));
    setIsBusy(false);
    if (failure?.code === "age_unknown") setGate(said === "under" ? "under" : "age");
    else setPaused(null);
    if (failure && !(failure.code === "age_unknown" && said === "under")) setProblem(failure.status === 429 ? "Too many tries. Wait a while, then try again." : REASONS[failure.code ?? ""] ?? whenWrong);
    return !failure;
  };

  const goTo = (provider: Way) =>
    attempt(() => authClient.signIn.social({ provider, callbackURL: home ?? HOME, errorCallbackURL: "/sign-in" }), FAILED);

  const send = async () => {
    const to = email.trim();
    const isSent = await attempt(() => authClient.emailOtp.sendVerificationOtp({ email: to, type: "sign-in" }), "The email didn’t send. Check the address and try again.");
    if (!isSent) return;
    try {
      localStorage.setItem(ASKED_KEY, to.toLowerCase());
      if (home) localStorage.setItem(HOME_KEY, home);
      else localStorage.removeItem(HOME_KEY);
    } catch {
      // Storage is off, so the link asks before signing in.
    }
    setCode("");
    setSentTo(to);
  };

  const enter = async (link: LinkedCode, whenWrong: string) => {
    setPaused(link);
    const isIn = await attempt(() => authClient.signIn.emailOtp({ email: link.email, otp: link.code }), whenWrong);
    // A full load, so the account and this browser's list come together from the start.
    if (isIn) location.assign(home ?? takeHome() ?? HOME);
    return isIn;
  };

  const pass = (next: typeof gate) => {
    setGate(next);
    setProblem("");
    requestAnimationFrame(() => heading.current?.focus());
  };

  const giveAge = async (month: string, year: string) => {
    const answer = answerFor(month, year);
    if (!answer) return;
    document.cookie = ageCookie(answer, location.protocol === "https:");
    setSaid(answer);
    pass(answer === "under" ? "under" : null);
    if (answer === "under" || !paused) return;
    await enter(paused, "That code was already used, or it ran out. Get a new one.");
  };

  const typeCode = async () => {
    await enter({ email: sentTo, code }, "That code isn’t right, or it ran out. Check it, or get a new one.");
  };

  const followLink = async (link: LinkedCode) => {
    if (await enter(link, "That link was already used, or it ran out. Get a new one.")) return;
    setLinked(null);
    setEmail(link.email);
  };

  const openLink = useEffectEvent(() => {
    const link = readLink(location.hash);
    if (!link) return;
    history.replaceState(null, "", location.pathname);
    setSentTo("");
    setLinked(link);
    // Someone else's link would put this browser's list in their account, so a browser that didn't ask for it checks first.
    let asked: string | null = null;
    try {
      asked = localStorage.getItem(ASKED_KEY);
    } catch {
      // Storage is off.
    }
    if (asked === link.email.toLowerCase()) void followLink(link);
  });

  useEffect(() => {
    openLink();
    const onChange = () => openLink();
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);

  const submit = (step: () => Promise<void>) => (event: FormEvent) => {
    event.preventDefault();
    void step();
  };

  const title = linked ? "Sign in" : gate === "under" ? "Rank without a profile" : gate === "age" ? "When were you born?" : !sentTo ? "Sign in" : logsCodes ? "Enter your code" : "Check your email";
  const hasOne = <button type="button" className="quiet" disabled={isBusy} onClick={() => pass(null)}>I already have a profile</button>;

  return (
    <div className="manga">
      <SiteNav />
      <main className="sign-in">
        <h1 ref={heading} tabIndex={-1}>{title}</h1>
        {linked ? (
          <>
            <p>You’re signing in as {linked.email}.</p>
            <button type="button" className="go site-button" disabled={isBusy} onClick={() => void followLink(linked)}>Sign in</button>
            <div className="others">
              <button type="button" className="quiet" disabled={isBusy} onClick={() => setLinked(null)}>Use another way</button>
            </div>
          </>
        ) : gate === "under" ? (
          <>
            <p>You need to be {YOUNGEST} to make a profile. You can still rank anime and keep a watch list here. They stay in this browser.</p>
            <Link href="/rankings" className="go site-button">Go to your rankings</Link>
            <div className="others">{hasOne}</div>
          </>
        ) : gate === "age" ? (
          <BornForm hint="We ask everyone who’s new. Other people never see it." isBusy={isBusy} onAnswer={(month, year) => void giveAge(month, year)} onProblem={setProblem}>
            <div className="others">{hasOne}</div>
          </BornForm>
        ) : sentTo ? (
          <form onSubmit={submit(typeCode)}>
            {!logsCodes && <p>We sent a link to {sentTo}. Click it and you’re in.</p>}
            <label>
              {logsCodes ? `The 6 numbers for ${sentTo}, from this site’s log` : "Or type the 6 numbers from the email"}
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
              <button type="button" className="quiet" disabled={isBusy} onClick={() => void send()}>{logsCodes ? "Get a new code" : "Send it again"}</button>
              <button type="button" className="quiet" onClick={() => { setSentTo(""); setProblem(""); }}>Use another way</button>
            </div>
          </form>
        ) : (
          <>
            <p>New here? This makes your profile too. Your rankings and watch list come with you, on every device.</p>
            {providers.map(({ way, name, mark }) => (
              <button key={way} type="button" className="provider site-button" disabled={isBusy} onClick={() => void goTo(way)}>{mark}Continue with {name}</button>
            ))}
            {ways.email && (
              <form onSubmit={submit(send)} data-after={providers.length > 0 || undefined}>
                <label>
                  {providers.length > 0 ? "Or use your email" : "Your email"}
                  <input key="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
                </label>
                {logsCodes && <p>This copy runs on your computer and can’t send email. Your link and code will be in its log.</p>}
                <button type="submit" className="go" disabled={isBusy}>{logsCodes ? "Get a link" : "Email me a link"}</button>
              </form>
            )}
          </>
        )}
        <p className="problem" role="alert" id="sign-in-problem">{problem}</p>
        <Link href="/privacy" className="quiet">What we keep, and who can see it</Link>
      </main>
    </div>
  );
}
