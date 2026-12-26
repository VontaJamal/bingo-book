import type { Stream } from "../../lib/streaming";

/**
 * The services that have it. Nothing until that's known (undefined), so the line keeps its place,
 * and nothing at all for what isn't out yet or when nobody could say (null).
 */
export function WhereToWatch({ streams }: { streams: Stream[] | null | undefined }) {
  if (streams === null) return null;
  if (streams === undefined) return <div className="streams" />;
  if (streams.length === 0) {
    return <p className="streams">Set sail to watch.</p>;
  }
  return (
    <div className="streams">
      <h2>Watch it on</h2>
      <ul>
        {streams.map(({ service, href }) => (
          <li key={service}>
            <a data-service={service} href={href} target="_blank" rel="noopener noreferrer">{service}<span className="sr-only"> (opens in a new tab)</span></a>
          </li>
        ))}
      </ul>
      <p>Depends on your country</p>
    </div>
  );
}
