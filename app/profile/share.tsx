import "./share.css";
import Link from "next/link";
import { useRef, useState } from "react";
import { SPOTS } from "../../lib/board";
import { type Fours, picturesOf } from "../../lib/picture";
import { profileHref } from "../../lib/site";
import type { ProfileReply } from "../api/profile/types";
import { PictureDialog } from "./picture-dialog";

const PANEL = "share-panel";

/** Everything for showing someone a profile. It's a click away, because nobody needs it every time they look at their own. */
export function Share({ profile: { name, handle, code }, fours, mangaLeft }: { profile: ProfileReply; fours: Fours; mangaLeft: number }) {
  const panel = useRef<HTMLDivElement>(null);
  const [isPicturing, setIsPicturing] = useState(false);
  const [said, setSaid] = useState("");
  const href = profileHref(handle);
  const copy = (text: string, done: string) => navigator.clipboard.writeText(text).then(() => setSaid(done), () => setSaid(`Copy it from here: ${text}`));
  return (
    <>
      <button type="button" className="go share" popoverTarget={PANEL}>Share</button>
      <div ref={panel} id={PANEL} className="share-panel" popover="auto" role="group" aria-label="Share your profile" onToggle={() => setSaid("")}>
        {/* Closed first, so the focus is back on "Share" once the picture is closed too. */}
        {picturesOf(fours, SPOTS).length > 0 && <button type="button" onClick={() => { panel.current?.hidePopover(); setIsPicturing(true); }}>Make a picture</button>}
        <button type="button" onClick={() => void copy(location.origin + href, "Link copied.")}>Copy link</button>
        <button type="button" onClick={() => void copy(code, "ID copied.")}>Copy ID <span>{code}</span></button>
        <Link href={href}>See what others see</Link>
        <p role="status">{said}</p>
      </div>
      {isPicturing && <PictureDialog name={name} fours={fours} mangaLeft={mangaLeft} onClose={() => setIsPicturing(false)} />}
    </>
  );
}
