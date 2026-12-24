"use client";

import "./who-likes.css";
import Link from "next/link";
import { useId, useLayoutEffect, useState } from "react";
import type { Who } from "../../lib/village";
import { HAS_ACCOUNTS, profileHref } from "../../lib/site";
import { useAccount } from "../account";
import { Place } from "./place";

interface Found { people: Who[]; hasMore: boolean }

/** Other people who like a show, on its page. Without any, there's nothing here. */
export function WhoLikes({ ids }: { ids: number[] }) {
  const title = useId();
  const { profile } = useAccount();
  const key = ids.join(",");
  const [found, setFound] = useState<Found & { key: string } | null>(null);

  // A layout effect, so it asks while the slash is still passing.
  useLayoutEffect(() => {
    if (!HAS_ACCOUNTS || !key) return;
    const controller = new AbortController();
    // The page is complete without it, so when this fails there's just no section.
    fetch(`/api/village/who?anime=${key}`, { priority: "low", signal: controller.signal })
      .then(async (response) => { if (response.ok) setFound({ key, ...((await response.json()) as Found) }); })
      .catch(() => {});
    return () => controller.abort();
  }, [key]);

  const others = found?.key === key ? found.people.filter(({ handle }) => handle !== profile?.handle) : [];
  if (!found || others.length === 0) return null;
  return (
    <section className="who-likes" aria-labelledby={title}>
      <h2 id={title}>Who’s into it</h2>
      <ul>
        {others.map(({ name, handle, place }) => (
          <li key={handle}><Link href={profileHref(handle)}><Place place={place} /><span className="name">{name}</span></Link></li>
        ))}
      </ul>
      <Link className="quiet" href={`/village?anime=${key}`}>{found.hasMore ? "See everyone who’s into it" : "See what else they like"}</Link>
    </section>
  );
}
