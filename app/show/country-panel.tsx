import { useId, useState } from "react";
import { type Countries, countriesOf, sayIn, sayReach, toName } from "../../lib/countries";

/** Looks up one country at a time, starting with the visitor's own. */
export function CountryPanel({ id, shown, countries }: { id: string; shown: string[]; countries: Countries }) {
  const all = countriesOf(shown, countries);
  const [country, setCountry] = useState(countries.here && all.includes(countries.here) ? countries.here : "");
  const picker = useId();
  return (
    <div id={id} className="countries" popover="auto" role="group" aria-label="Countries">
      <label htmlFor={picker}>Can I watch it in</label>
      <select id={picker} value={country} onChange={(event) => setCountry(event.target.value)}>
        {!country && <option value="">Pick a country</option>}
        {all.map((one) => <option key={one} value={one}>{toName(one)}</option>)}
      </select>
      <ul aria-live="polite">
        {shown.map((service) => {
          const reach = countries.services[service];
          const answer = country && sayIn(country, reach);
          return (
            <li key={service} data-service={service}>
              <strong>{service}</strong>
              {reach && <span>{sayReach(reach)}</span>}
              {answer && <b data-answer={answer}>{answer}</b>}
            </li>
          );
        })}
      </ul>
      {/* TMDB's terms ask for the logo and these words, and to name JustWatch. */}
      <p>
        <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer"><img src="/tmdb.svg" alt="TMDB" width="42" height="18" loading="lazy" /></a>
        <span>Countries from <a href="https://www.justwatch.com" target="_blank" rel="noopener noreferrer">JustWatch</a>. This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.</span>
      </p>
    </div>
  );
}
