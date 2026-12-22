"use client";

import { useLayoutEffect, useState } from "react";
import type { Board, ShowFacts } from "../../../lib/board";
import { fetchSynopsis } from "../../../lib/catalog";
import type { Show } from "../../../lib/shows";
import { useCollection } from "../../collection";
import { UndoBar } from "../../undo-bar";
import { Details } from "../details";
import { GradeControl, RareActions } from "../grade-control";
import { useTakeOff } from "../use-take-off";

function useSynopsis(id: number | undefined) {
  const [synopsis, setSynopsis] = useState<string | null>(null);
  // A layout effect, so it asks while the slash is still passing.
  useLayoutEffect(() => {
    if (id === undefined) return;
    const controller = new AbortController();
    // The page is complete without it, so a busy catalog just means no synopsis.
    fetchSynopsis(id, controller.signal).then(setSynopsis, () => {});
    return () => controller.abort();
  }, [id]);
  return synopsis;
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
  const { shows, board, place, stand } = collection;
  const { bar, takeOut, takeDown } = useTakeOff(collection);
  const synopsis = useSynopsis(show.id ?? undefined);
  const grading = { show, shows, board, place, stand, onTakeDown: () => takeDown(show) };

  return (
    <>
    <Details {...show} cover={(show.id === null && board.whole?.[show.name]?.cover) || show.cover} facts={facts} synopsis={synopsis} shows={shows} board={board} from={slug} foot={<RareActions {...grading} onForget={() => takeOut(show)} />}>
      <GradeControl {...grading} />
    </Details>
    <UndoBar {...bar} />
    </>
  );
}
