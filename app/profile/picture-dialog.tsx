import "./picture-dialog.css";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SPOTS } from "../../lib/board";
import { type Fours, type PictureKind, picturesOf } from "../../lib/picture";
import { type Drawn, drawPicture, SIZE } from "./draw-picture";

const SAYS: Record<PictureKind, string> = { both: "Anime and manga", anime: "Anime", manga: "Manga", ever: "Four favorites ever" };

interface Props {
  name: string;
  fours: Fours;
  /** How many more manga someone into both has to pick before they can be in it. */
  mangaLeft: number;
  onClose: () => void;
}

/** A picture of someone's fours, to post or send. It's made before they press anything, because a browser only shares right after a press. */
export function PictureDialog({ name, fours, mangaLeft, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const kinds = picturesOf(fours, SPOTS);
  const [kind, setKind] = useState<PictureKind>(kinds[0] ?? "anime");
  const [tries, setTries] = useState(0);
  /** "failed" is when there's no picture at all. */
  const [done, setDone] = useState<{ of: string; drawn: Drawn | "failed" } | null>(null);
  const [said, setSaid] = useState("");
  useEffect(() => dialog.current?.showModal(), []);

  const asked = `${kind} ${tries}`;
  useEffect(() => {
    let isOld = false;
    const finish = (drawn: Drawn | "failed") => { if (!isOld) setDone({ of: asked, drawn }); };
    drawPicture(kind, fours, name).then(finish, () => finish("failed"));
    return () => { isOld = true; };
    // The fours can't change while this is open.
  }, [asked]);

  const last = done && done.drawn !== "failed" ? done.drawn : null;
  /** The one before stays up until the next one is there, but only the one they asked for can be sent. */
  const ready = done?.of === asked ? last : null;
  const hasFailed = done?.of === asked && done.drawn === "failed";
  // Phones have it, and some computers.
  const canShare = !!last && !!navigator.canShare?.({ files: [last.file] });
  const canCopy = typeof ClipboardItem !== "undefined" && !!navigator.clipboard?.write;

  const share = () => navigator.share({ files: [ready!.file] }).catch((error: Error) => {
    // They closed it without sending.
    if (error.name !== "AbortError") setSaid("That didn’t open. Save the picture instead.");
  });
  const copy = () => navigator.clipboard.write([new ClipboardItem({ "image/png": ready!.file })]).then(() => setSaid("Picture copied."), () => setSaid("That didn’t copy. Save the picture instead."));
  const again = () => { setSaid(""); setTries(tries + 1); };

  return (
    <dialog ref={dialog} closedby="any" className="swap picture" aria-labelledby="picture-title" onClose={onClose}>
      <div className="preview" aria-busy={!ready && !hasFailed}>
        {last && <img src={last.src} alt={`${name}: ${(kind === "both" ? [...fours.anime, ...fours.manga] : fours[kind]).map(({ label }) => label).join(", ")}`} width={SIZE.width} height={SIZE.height} />}
        {!last && !hasFailed && <p>Making your picture…</p>}
      </div>
      <div>
        <h2 id="picture-title">Your picture</h2>
        {kinds.length > 1 && (
          <fieldset>
            <legend>What’s in it</legend>
            {kinds.map((one) => (
              <label key={one}><input type="radio" name="picture" checked={one === kind} onChange={() => { setSaid(""); setKind(one); }} />{SAYS[one]}</label>
            ))}
          </fieldset>
        )}
        {mangaLeft > 0 && <p><Link href="/manga">Pick {mangaLeft === SPOTS ? "four" : mangaLeft} {mangaLeft < SPOTS && "more "}manga</Link> to have them in it too.</p>}
        <div className="actions">
          {canShare && <button type="button" className="go" disabled={!ready} onClick={() => void share()}>Share</button>}
          {/* A button that saves, so it can wait for the picture like the others. */}
          <button type="button" className={canShare ? undefined : "go"} disabled={!ready} onClick={() => save(ready!)}>Save picture</button>
          {canCopy && !canShare && <button type="button" disabled={!ready} onClick={() => void copy()}>Copy picture</button>}
          <button type="button" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <p role="status">
          {hasFailed ? "The picture couldn’t be made." : ready && ready.missing > 0 ? `${ready.missing === 1 ? "A cover" : `${ready.missing} covers`} didn’t load.` : said}
        </p>
        {(hasFailed || (ready && ready.missing > 0)) && <button type="button" className="quiet" onClick={again}>Try again</button>}
      </div>
    </dialog>
  );
}

function save({ src, file }: Drawn) {
  const link = document.createElement("a");
  link.href = src;
  link.download = file.name;
  link.click();
}
