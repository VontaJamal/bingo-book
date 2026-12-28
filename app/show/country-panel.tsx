import Link from "next/link";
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
      {/* JustWatch has to be named with its data. TMDB's logo and sentence are on the credits page. */}
      <p>Data: <a href="https://www.justwatch.com" target="_blank" rel="noopener noreferrer">JustWatch</a> · <Link href="/credits">Credits</Link></p>
    </div>
  );
}
