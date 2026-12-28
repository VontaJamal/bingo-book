import Link from "next/link";
import type { SeasonedShow } from "../../lib/seasons";

interface Props {
  show: SeasonedShow;
  /** The one the page is about. */
  id: number;
  hrefOf: (id: number) => string;
}

/** Every season of a show, to switch between on its page. */
export function Seasons({ show, id, hrefOf }: Props) {
  return (
    <nav className="seasons" aria-label="Seasons">
      <ul>
        {show.seasons.map((season) => (
          <li key={season.id}>
            {/* It's the same page, so going back leaves the show instead of walking through its seasons. */}
            <Link href={hrefOf(season.id)} replace scroll={false} aria-current={season.id === id ? "page" : undefined}>
              {season.label}
              {season.starts !== undefined && <small> {season.year ?? "Not out yet"}</small>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
