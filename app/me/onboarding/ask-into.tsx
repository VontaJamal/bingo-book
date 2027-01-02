import type { Anime } from "../../../lib/catalog";
import type { Into } from "../../../lib/shelf";
import { toShow } from "../../../lib/shows";
import { Poster } from "../../board/poster";
import { STUCK, useSignOut } from "../../use-sign-out";

const SAYS: Record<Into, string> = { anime: "Anime", manga: "Manga", both: "Both" };
/** Naruto, ONE PIECE and Demon Slayer: covers that read in color and in ink. */
const COVERS: Record<Into, number> = { anime: 20, manga: 21, both: 101922 };

/** One tap, and they're on their way. */
export function AskInto({ popular, email, onPick }: { popular: Anime[]; email: string; onPick: (into: Into) => void }) {
  const { leave, isLeaving, isStuck } = useSignOut();
  const panel = (into: Into, i: number) => {
    const show = toShow(popular.find(({ id }) => id === COVERS[into]) ?? popular[i]!);
    return (
      <button key={into} type="button" data-into={into} onClick={() => onPick(into)}>
        <span className="art"><span className="inside"><Poster show={show} big />{into === "both" && <span className="inked"><Poster show={show} big /></span>}</span></span>
        <b>{SAYS[into]}</b>
      </button>
    );
  };
  return (
    <main className="alone">
      <h1 tabIndex={-1}>What are you <em>into?</em></h1>
      <div className="intos">{(["anime", "manga", "both"] as const).map(panel)}</div>
      <p className="small-print">You can change this any time in your account menu.</p>
      {/* A new profile is often the wrong one: another Google account makes another one. */}
      <p className="small-print">Signed in as {email} <button type="button" className="quiet" disabled={isLeaving} onClick={leave}>{isLeaving ? "Signing out…" : "Use another account"}</button> <span role="status">{isStuck && STUCK}</span></p>
    </main>
  );
}
