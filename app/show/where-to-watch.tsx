"use client";

import { useEffect, useId, useState } from "react";
import { type Countries, sayAll, sayHere } from "../../lib/countries";
import type { Stream } from "../../lib/streaming";
import { SetSail } from "./set-sail";

const WAIT_MS = 3_000;

/** Undefined while it's on its way, and null when nobody knows. */
function useCountries(id: number | null): Countries | null | undefined {
  const [found, setFound] = useState<{ id: number; countries: Countries | null } | null>(null);
  useEffect(() => {
    if (id === null) return;
    const controller = new AbortController();
    const settle = (countries: Countries | null) => { if (!controller.signal.aborted) setFound({ id, countries }); };
    fetch(`/api/countries?anime=${id}`, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(WAIT_MS)]) })
      .then(async (response) => settle(response.ok ? ((await response.json()) as Countries | null) : null))
      .catch(() => settle(null));
    return () => controller.abort();
  }, [id]);
  if (id === null) return null;
  return found?.id === id ? found.countries : undefined;
}

/**
 * The services that have it, and in which countries. Nothing until that's known (undefined), so the line keeps its
 * place, and nothing at all for what isn't out yet or when nobody could say (null).
 */
export function WhereToWatch({ id, streams }: { id: number | null; streams: Stream[] | null | undefined }) {
  const panel = useId();
  const countries = useCountries(id);
  if (streams === null) return null;
  if (streams?.length === 0) return <SetSail />;
  // Both come at once, so the page moves only one time.
  if (streams === undefined || countries === undefined) return <div className="streams" />;

  const shown = streams.map(({ service }) => service);
  const here = countries && sayHere(shown, countries);
  const isKnown = countries !== null && shown.some((service) => countries.services[service]);
  return (
    <>
      <div className="streams">
        <h2>Watch it on</h2>
        <ul>
          {streams.map(({ service, href }) => (
            <li key={service}>
              <a data-service={service} href={href} target="_blank" rel="noopener noreferrer">{service}<span className="sr-only"> (opens in a new tab)</span></a>
            </li>
          ))}
        </ul>
        {isKnown && (
          <p>
            {here && <span>{here}</span>}
            <button type="button" className="quiet" popoverTarget={panel}>{here ? "Other countries" : "Which countries?"}</button>
          </p>
        )}
      </div>
      {isKnown && (
        <div id={panel} className="countries" popover="auto" role="group" aria-label="Countries">
          <dl>
            {shown.map((service) => {
              const reach = countries.services[service];
              return (
                <div key={service} data-service={service}>
                  <dt>{service}</dt>
                  <dd>{reach ? sayAll(reach) : "We don’t know which countries"}</dd>
                </div>
              );
            })}
          </dl>
          <p>Countries from <a href="https://www.justwatch.com" target="_blank" rel="noopener noreferrer">JustWatch</a>, by way of TMDB.</p>
          <p className="credit">
            <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer"><img src="/tmdb.svg" alt="TMDB" width="70" height="30" loading="lazy" /></a>
            {/* TMDB's terms ask for the logo and these words. */}
            This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.
          </p>
        </div>
      )}
    </>
  );
}
