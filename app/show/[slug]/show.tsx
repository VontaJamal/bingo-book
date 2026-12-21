"use client";

import { useEffect, useState } from "react";
import type { Board, ShowFacts } from "../../../lib/board";
import { fetchSynopsis } from "../../../lib/catalog";
import type { Show } from "../../../lib/shows";
import { useCollection } from "../../collection";
import { Details } from "../details";
import { GradeControl, RareActions } from "../grade-control";

function useSynopsis(id: number | undefined) {
  const [synopsis, setSynopsis] = useState<string | null>(null);
  useEffect(() => {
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
  const { shows, board, place } = useCollection(listed, start);
  const synopsis = useSynopsis(show.isFranchise ? undefined : show.cover?.id);
  const grading = { show, shows, board, place };

  return (
    <Details {...show} facts={facts} synopsis={synopsis} shows={shows} board={board} from={slug} foot={<RareActions {...grading} />}>
      <GradeControl {...grading} />
    </Details>
  );
}
