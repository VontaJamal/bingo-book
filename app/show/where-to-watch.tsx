"use client";

import { useEffect, useState } from "react";
import { type Stream, streamsAt } from "../../lib/streaming";
import { SetSail } from "./set-sail";

const WAIT_MS = 3_000;

/** The services that have it in the visitor's country. Undefined while that's on its way, and null when nobody knows. */
function useHomeServices(id: number | null): string[] | null | undefined {
  const [found, setFound] = useState<{ id: number; services: string[] | null } | null>(null);
  useEffect(() => {
    if (id === null) return;
    const controller = new AbortController();
    const settle = (services: string[] | null) => { if (!controller.signal.aborted) setFound({ id, services }); };
    fetch(`/api/streams?anime=${id}`, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(WAIT_MS)]) })
      .then(async (response) => settle(response.ok ? ((await response.json()) as string[] | null) : null))
      .catch(() => settle(null));
    return () => controller.abort();
  }, [id]);
  if (id === null) return null;
  return found?.id === id ? found.services : undefined;
}

/**
 * The services that have it where the visitor is, or AniList's when nobody knows that. Nothing until that's known,
 * so the line keeps its place, and nothing at all for what isn't out yet or when nobody could say (null).
 */
export function WhereToWatch({ id, label, streams }: { id: number | null; label: string; streams: Stream[] | null | undefined }) {
  const services = useHomeServices(id);
  if (streams === null) return null;
  // Both are waited for, so no button goes away again.
  if (streams === undefined || services === undefined) return <div className="streams" />;
  const shown = services ? streamsAt(services, streams, label) : streams;
  if (shown.length === 0) return <SetSail />;
  return (
    <div className="streams">
      <h2>Watch it on</h2>
      <ul>
        {shown.map(({ service, href }) => (
          <li key={service}>
            <a data-service={service} href={href} target="_blank" rel="noopener noreferrer">{service}<span className="sr-only"> (opens in a new tab)</span></a>
          </li>
        ))}
      </ul>
    </div>
  );
}
