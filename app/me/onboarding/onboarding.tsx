"use client";

import "./onboarding.css";
import { animate, random, spring } from "animejs";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EMPTY } from "../../../lib/board";
import type { Anime } from "../../../lib/catalog";
import type { Kinds } from "../../../lib/landing";
import { nextStep, planOf, type Step } from "../../../lib/onboarding";
import type { ProfileReply } from "../../api/profile/types";
import { useAccount } from "../../account";
import { AccountMenu } from "../../account-menu";
import { calm } from "../../board/calm";
import { Brand } from "../../brand";
import { useCollection } from "../../collection";
import { burst } from "../../landing/party";
import { useMangaCollection } from "../../manga/collection";
import { readSaved } from "../../saved";
import { setInto, useInto } from "../../side";
import { SiteNav } from "../../site-nav";
import { useIsHere } from "../../use-is-here";
import { useTabTitle } from "../../use-tab-title";
import { AskInto } from "./ask-into";
import { Done } from "./done";
import { GradeStep } from "./grade-step";
import { AskVillage, NameStep } from "./name-step";
import { PickStep } from "./pick-step";
import { Sheet, type SheetProps } from "./sheet";

const TITLES: Record<Step, string> = { into: "What are you into?", pick: "Pick your four", grade: "Grade a few", name: "Pick a name", village: "The Village", done: "Your profile" };
/** Only the computer has room for the page to tilt. */
const WIDE = "(min-width: 861px)";

interface Props {
  email: string;
  /** What to suggest for the name. */
  suggested: string;
  /** Null until they've picked the name other people see. */
  profile: ProfileReply | null;
  isTeen: boolean;
  popular: Anime[];
  kinds: Kinds;
}

/** What someone new sees right after they sign in. Every answer goes on their page while they watch. */
export function Onboarding(props: Props) {
  const isHere = useIsHere();
  const { status, isBehind } = useAccount();
  // What they picked before they signed in joins the account first. It decides what's left to ask.
  const [isReady, setIsReady] = useState(false);
  useLayoutEffect(() => { if (isHere && (status === "in" || isBehind)) setIsReady(true); }, [isHere, status, isBehind]);
  return isReady ? <Steps {...props} /> : <Frame><main aria-busy="true" /></Frame>;
}

const Frame = ({ children, isInk = false }: { children: ReactNode; isInk?: boolean }) => (
  <div className="manga onboarding" data-ink={isInk || undefined}>
    <header className="site-nav"><Brand /><AccountMenu isForMembers /></header>
    {children}
  </div>
);

function Steps({ email, suggested, profile, isTeen, popular, kinds }: Props) {
  const into = useInto() ?? "anime";
  const isManga = into === "manga";
  const anime = useCollection([], EMPTY);
  const manga = useMangaCollection();
  const [plan] = useState(() => planOf(readSaved(), { hasName: !!profile, isTeen }));
  const [step, setStep] = useState<Step>(plan[0]!);
  const [name, setName] = useState(profile?.name ?? suggested);
  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const air = useRef<HTMLDivElement>(null);
  const isFirst = useRef(true);
  useTabTitle(TITLES[step]);

  const go = (to: Step) => {
    // The browser's Back button goes back a question. Once there's a page, there's nothing to go back to.
    if (to === "done") history.replaceState(null, "", location.pathname);
    else history.pushState(null, "", `#${to}`);
    setStep(to);
  };
  const next = (now = into) => go(nextStep(plan, step, now));

  useEffect(() => {
    if (location.hash) history.replaceState(null, "", location.pathname);
    const back = () => setStep((now) => (now === "done" ? now : plan.find((one) => one !== "done" && `#${one}` === location.hash) ?? plan[0]!));
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, [plan]);

  useLayoutEffect(() => {
    const title = root.current?.querySelector<HTMLElement>("h1");
    if (title && !calm()) animate(title, { x: [-70, 0], skewX: ["-9deg", "-9deg"], opacity: [0, 1], ease: spring({ stiffness: 300, damping: 22 }) });
    if (!isFirst.current) {
      scrollTo({ top: 0, behavior: "instant" });
      // The name has a box of its own to start in.
      if (step !== "name") title?.focus({ preventScroll: true });
    }
    isFirst.current = false;
  }, [step]);

  /** Every answer lands on the page, and the page feels it. */
  const thump = () => {
    if (!sheet.current || calm() || !matchMedia(WIDE).matches) return;
    animate(sheet.current, { rotateX: [random(-9, -5), 0], rotateY: [random(-10, 10), 0], scale: [1.03, 1], ease: spring({ stiffness: 220, damping: 11 }) });
  };
  const party = (from: Element, count = 12) => {
    if (!air.current || calm()) return;
    const box = from.getBoundingClientRect();
    burst(air.current, box.left + box.width / 2, box.top + 10, count, 170);
  };

  const { shows, board } = isManga ? manga : anime;
  const isNamed = step === "name" || step === "village" || !!profile;
  const sheetOf = (props: Partial<SheetProps> = {}) => <div className="beside"><Sheet ref={sheet} name={isNamed ? name : ""} shows={shows} board={board} popular={popular} {...props} /></div>;
  const shared = { isManga, anime, manga, popular, sheetOf, thump, party, onNext: () => next() };

  return (
    <div ref={root}>
      {step === "done" ? (
        <div className="manga onboarding" data-ink={isManga || undefined}>
          <SiteNav />
          <Done into={into} isTeen={isTeen} shows={shows} board={board} popular={popular} kinds={kinds} party={party} />
        </div>
      ) : (
        <Frame isInk={isManga && step !== "into"}>
          {step === "into" && <AskInto popular={popular} email={email} onPick={(picked) => { setInto(picked); next(picked); }} />}
          {step === "pick" && <PickStep {...shared} />}
          {step === "grade" && <GradeStep {...shared} kinds={kinds} />}
          {step === "name" && <NameStep name={name} isTeen={isTeen} isAsked={nextStep(plan, "name", into) === "village"} onType={setName} onNext={shared.onNext} sheet={sheetOf()} />}
          {step === "village" && <AskVillage name={name} onNext={shared.onNext} sheet={sheetOf()} />}
        </Frame>
      )}
      <div className="onboarding-air" ref={air} aria-hidden="true" />
    </div>
  );
}
