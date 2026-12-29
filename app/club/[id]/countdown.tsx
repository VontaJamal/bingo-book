import "./countdown.css";
import { useEffect, useState } from "react";
import { countdownDays, daysLeft } from "../../../lib/club";
import { useIsHere } from "../../use-is-here";
import { When } from "../when";

const KEY = "club-days";

/** The number someone saw here the last time, in this browser. */
function lastSeen(club: string): number | null {
  try {
    const seen: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}")[club];
    return typeof seen === "number" ? seen : null;
  } catch {
    return null;
  }
}

function saveSeen(club: string, left: number) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...JSON.parse(localStorage.getItem(KEY) ?? "{}"), [club]: left }));
  } catch { /* Without room to save it, the number just comes in again next time. */ }
}

/** How long the club still has: a big number and the days up to the last one. When the number isn't the one they saw last, the old one gets knocked out by the new one. */
export function Countdown({ club, startedAt, endsAt }: { club: string; startedAt: string; endsAt: string }) {
  const isHere = useIsHere();
  const [now, setNow] = useState(() => new Date());
  const [last, start] = [new Date(endsAt), new Date(startedAt)];
  const left = Math.max(0, daysLeft(last, now));
  const [change, setChange] = useState<{ from: number | null; to: number } | null>(null);

  // A page that stays open goes to the next day by itself.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const from = lastSeen(club);
    if (from === left) return;
    saveSeen(club, left);
    setChange({ from, to: left });
  }, [club, left]);

  if (!isHere) return <div className="countdown" />;
  const isChanging = change?.to === left;
  return (
    <div className="countdown" data-soon={left <= 3 || undefined} data-changing={isChanging || undefined}>
      <p className="until">
        {left > 0 && <span className="number">{isChanging && change.from !== null && <s key={change.from} aria-hidden="true">{change.from}</s>}<b key={left}>{left}</b></span>}
        <span className="unit">{left === 0 ? "Last day" : left === 1 ? "day left" : "days left"}</span>
      </p>
      <ol aria-hidden="true">
        {countdownDays(start, last, now).map((one, i) => one
          ? <li key={one.day.getTime()} className={one.is} style={{ "--i": i } as React.CSSProperties}><span>{one.day.toLocaleDateString("en-US", { weekday: "short" })}</span><b>{one.day.getDate()}</b></li>
          : <li key="more" className="more" />)}
      </ol>
      <p className="by">Finish by <When at={endsAt} /></p>
    </div>
  );
}
