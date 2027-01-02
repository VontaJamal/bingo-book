import "./search.css";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Anime } from "../../lib/catalog";
import { toMangaShow } from "../../lib/shelf";
import { Poster } from "../board/poster";
import { useDebounced } from "../browse/browser";
import { useCatalog } from "../browse/use-catalog";
import { Glass } from "./glass";

const MOST = 16;

/** Finds any manga by name, the way the search for anime does. */
export function MangaSearch({ to, onPick, onClose }: { to: string; onPick: (manga: Anime) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState("");
  const text = typed.trim();
  const asked = useDebounced(text, 300);
  const { anime: found, status } = useCatalog(asked ? { manga: "search", text: asked } : { manga: "popular" });
  useEffect(() => dialog.current?.showModal(), []);
  const close = () => dialog.current?.close();
  const isLooking = asked !== text || status === "loading";

  return createPortal(
    <dialog ref={dialog} closedby="any" className="search ink" aria-label={`Add a manga to ${to}`} onClose={onClose}>
      <p className="to">Add to {to}</p>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isLooking) list.current?.querySelector("button")?.click();
        }}
      >
        <Glass />
        <input type="search" autoFocus value={typed} onChange={(event) => setTyped(event.target.value)} aria-label="Name of the manga" placeholder="Search any manga" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" />
        <button type="button" onClick={close} aria-label="Close"><span aria-hidden="true">✕</span></button>
      </form>
      <div ref={list} className="found">
        {!text && found.length > 0 && <h2>Popular</h2>}
        <ul data-typed={text !== "" || undefined}>
          {found.slice(0, MOST).map((manga) => (
            <li key={manga.id}>
              <button type="button" onClick={() => { onPick(manga); close(); }}>
                <span className="art"><Poster show={toMangaShow(manga)} /></span>
                <span className="name"><span>{manga.title}</span>{manga.year && <small>{manga.year}</small>}</span>
              </button>
            </li>
          ))}
        </ul>
        <p role="status">
          {isLooking && found.length === 0 && "Looking…"}
          {!isLooking && status === "error" && "The catalog didn’t answer. Check your connection."}
          {!isLooking && status === "ready" && found.length === 0 && "Nothing yet. Try the whole name, in Japanese or English."}
        </p>
      </div>
    </dialog>,
    document.body,
  );
}
