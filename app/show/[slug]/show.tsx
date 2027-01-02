"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import type { Board, ShowFacts } from "../../../lib/board";
import { type About, fetchAbout } from "../../../lib/catalog";
import type { Show } from "../../../lib/shows";
import { useAccount } from "../../account";
import { BestEver, useFavorite } from "../../favorite/use-favorite";
import { useCollection } from "../../collection";
import { UndoBar } from "../../undo-bar";
import { Details } from "../details";
import { GradeControl, PutUp, RareActions } from "../grade-control";
import { useTakeOff } from "../use-take-off";

/** A franchise isn't in the catalog. */
const NOTHING: About = { synopsis: null, streams: null };

/** Undefined until the catalog answers. */
function useAbout(id: number | null): Partial<About> {
  const [about, setAbout] = useState<Partial<About>>(id === null ? NOTHING : {});
  // A layout effect, so it asks while the slash is still passing.
  useLayoutEffect(() => {
    if (id === null) return;
    const controller = new AbortController();
    // The page is complete without it, so a busy catalog just means neither of them.
    fetchAbout(id, controller.signal).then(setAbout, () => {});
    return () => controller.abort();
  }, [id]);
  return about;
}

interface Props {
  slug: string;
  show: Show;
  facts: ShowFacts | null;
  listed: Show[];
  start: Board;
}

export function ShowPage({ slug, show, facts, listed, start }: Props) {
  const collection = useCollection(listed, start);
  const { shows, board, place, stand, undo, hasList } = collection;
  const { bar, say, takeOut, takeDown } = useTakeOff(collection);
  const pick = useFavorite(collection, say);
  const { synopsis = null, streams } = useAbout(show.id);
  const router = useRouter();
  const { status } = useAccount();
  // This page is about a show on the owner's list. Everyone else has the catalog's page for it.
  const elsewhere = hasList || status === "loading" ? null : show.id === null ? "/" : `/anime?id=${show.id}`;
  useEffect(() => {
    if (elsewhere) router.replace(elsewhere);
  }, [elsewhere, router]);
  const grading = { show, board, place, stand, onTakeDown: () => takeDown(show) };

  if (!hasList) return <main className="manga" />;
  return (
    <>
    <Details {...show} cover={(show.id === null && board.whole?.[show.name]?.cover) || show.cover} facts={facts} synopsis={synopsis} streams={streams} shows={shows} board={board} from={slug} foot={<><RareActions {...grading} pick={pick} onForget={() => takeOut(show)} />{pick.dialog}</>}>
      <BestEver show={show} pick={pick} />
      <GradeControl {...grading} />
      <PutUp show={show} shows={shows} board={board} place={place} undo={undo} say={say} />
    </Details>
    <UndoBar {...bar} />
    </>
  );
}
