import "./share.css";
import Link from "next/link";
import { useState } from "react";
import { profileHref } from "../../lib/site";
import type { ProfileReply } from "../api/profile/types";

const PANEL = "share-panel";

/** Everything for showing someone a profile. It's a click away, because nobody needs it every time they look at their own. */
export function Share({ profile: { handle, code } }: { profile: ProfileReply }) {
  const [said, setSaid] = useState("");
  const href = profileHref(handle);
  const copy = (text: string, done: string) => navigator.clipboard.writeText(text).then(() => setSaid(done), () => setSaid(`Copy it from here: ${text}`));
  return (
    <>
      <button type="button" className="go share" popoverTarget={PANEL}>Share</button>
      <div id={PANEL} className="share-panel" popover="auto" role="group" aria-label="Share your profile" onToggle={() => setSaid("")}>
        <button type="button" onClick={() => void copy(location.origin + href, "Link copied.")}>Copy link</button>
        <button type="button" onClick={() => void copy(code, "ID copied.")}>Copy ID <span>{code}</span></button>
        <Link href={href}>See what others see</Link>
        <p role="status">{said}</p>
      </div>
    </>
  );
}
