"use client";

import "./who-has.css";
import Link from "next/link";
import { useId, useLayoutEffect, useState } from "react";
import { COLORS } from "../../lib/colors";
import type { Who } from "../../lib/people";
import { GRADES } from "../../lib/rankings";
import { HAS_ACCOUNTS, profileHref } from "../../lib/site";
import { useAccount } from "../account";
import { GradeMark, sayGrade } from "../board/grade-mark";

interface Found { people: Who[]; hasMore: boolean }

function Place({ place }: { place: number }) {
  const grade = GRADES[place - 1];
  if (!grade) return <span className="who-four">Mt. Rushmore</span>;
  return <span className="who-grade" style={{ background: COLORS[grade][0], color: COLORS[grade][1] }}><GradeMark grade={grade} /><span className="sr-only">{sayGrade(grade)}</span></span>;
}

/** Other people who have a show, on its page. Without any, there's nothing here. */
export function WhoHas({ ids }: { ids: number[] }) {
  const title = useId();
  const { profile } = useAccount();
  const key = ids.join(",");
  const [found, setFound] = useState<Found & { key: string } | null>(null);

  // A layout effect, so it asks while the slash is still passing.
  useLayoutEffect(() => {
    if (!HAS_ACCOUNTS || !key) return;
    const controller = new AbortController();
    // The page is complete without it, so when this fails there's just no section.
    fetch(`/api/people/who?anime=${key}`, { priority: "low", signal: controller.signal })
      .then(async (response) => { if (response.ok) setFound({ key, ...((await response.json()) as Found) }); })
      .catch(() => {});
    return () => controller.abort();
  }, [key]);

  const others = found?.key === key ? found.people.filter(({ handle }) => handle !== profile?.handle) : [];
  if (!found || others.length === 0) return null;
  return (
    <section className="who-has" aria-labelledby={title}>
      <h2 id={title}>Who else has it</h2>
      <ul>
        {others.map(({ name, handle, place }) => (
          <li key={handle}><Link href={profileHref(handle)}><Place place={place} /><span className="name">{name}</span></Link></li>
        ))}
      </ul>
      <Link className="quiet" href={`/people?anime=${key}`}>{found.hasMore ? "See everyone who has it" : "See what else they like"}</Link>
    </section>
  );
}
