"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { SPOTS } from "../../../lib/board";
import { type Anime, whenFree } from "../../../lib/catalog";
import { fetchMangaDetails, type MangaDetails } from "../../../lib/manga";
import { mangaHref, toMangaShow } from "../../../lib/shelf";
import { toLarge } from "../../../lib/shows";
import { recall, remember } from "../../anime/known";
import { RushmoreDialog } from "../../board/rushmore-dialog";
import { Poster } from "../../board/poster";
import { useBusy } from "../../click-feedback";
import { GradeControl, PutUpButton } from "../../show/grade-control";
import { EpisodeCounter } from "../../watch/episode-counter";
import { useTakeOff } from "../../show/use-take-off";
import { useInto } from "../../side";
import { SiteNav } from "../../site-nav";
import { UndoBar } from "../../undo-bar";
import { useTabTitle } from "../../use-tab-title";
import { BackLink, PageName } from "../../way-back";
import { useMangaCollection } from "../collection";
import { Volume } from "./volume";

/** What has loaded, so going back to a manga shows it right away. */
const known = new Map<number, MangaDetails>();

function useDetails(id: number) {
  const [details, setDetails] = useState<MangaDetails | null>(() => known.get(id) ?? null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  // A layout effect, so it asks while the page is still turning.
  useLayoutEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const before = known.get(id) ?? null;
    setDetails(before);
    setFailed(false);
    if (!before) {
      whenFree(() => fetchMangaDetails(id, signal), signal).then((found) => {
        known.set(id, found);
        if (!signal.aborted) setDetails(found);
      }, () => signal.aborted || setFailed(true));
    }
    return () => controller.abort();
  }, [id, tries]);
  return { details, failed, retry: () => setTries((n) => n + 1) };
}

export function MangaTitle() {
  const id = Number(useSearchParams().get("id"));
  const { details, failed, retry } = useDetails(id);
  const collection = useMangaCollection();
  const show = collection.find(id);
  const recalled = recall(id);
  const manga: Anime | undefined = details?.manga ?? recalled;
  useBusy(!details && !failed);
  useTabTitle(manga?.title ?? null);

  return (
    <div className="paper">
      {manga && <PageName name={manga.title} />}
      <SiteNav />
      <main className="manga paper show" data-late>
        <div className="banner" data-plain={(details && !details.banner) || undefined} data-waiting={!details || undefined} style={details?.banner ? { backgroundImage: `url(${JSON.stringify(details.banner)})` } : undefined} />
        <BackLink className="back" otherwise={{ href: "/manga", label: "your manga rankings" }} />
        {failed && !details ? (
          <div className="wait" role="status">
            <p>This one didn’t load.</p>
            <button type="button" className="seen" onClick={retry}>Try again</button>
          </div>
        ) : (
          <>
            <header>
              {manga ? <Volume title={manga.title} color={manga.color}><Poster show={{ label: manga.title, cover: { large: manga.cover, extraLarge: details?.coverLarge ?? toLarge(manga.cover), color: manga.color } }} big /></Volume> : <div className="cover"><span className="poster blank" /></div>}
              <div className="words">
                {manga ? <h1 data-long={manga.title.length > 26 || undefined}>{manga.title}</h1> : <span className="blank line big" />}
                {details ? (
                  <>
                    <p className="facts">{[details.manga.year, details.kind, details.length].filter(Boolean).join("  ·  ")}</p>
                    {details.genres.length > 0 && <p className="genres">{details.genres.join(", ")}</p>}
                    {details.by && <p className="studio">{details.by}</p>}
                    {details.anime && <p className="studio">There’s an anime of it: <Link href={`/anime?id=${details.anime.id}`}><strong>{details.anime.title}</strong></Link></p>}
                  </>
                ) : (
                  <>
                    <p className="sr-only" role="status">Loading…</p>
                    <p className="facts"><span className="blank line" /></p>
                    <p className="genres"><span className="blank line" /></p>
                  </>
                )}
                {show || details ? <Yours key={id} id={id} chapters={details?.chapters ?? null} manga={details?.manga ?? recalled} collection={collection} /> : <div className="keep" />}
              </div>
            </header>
            {details?.synopsis && <section className="body" aria-label="About"><p>{details.synopsis}</p></section>}
            {details && details.related.length > 0 && (
              <section className="related" aria-labelledby="related">
                <h2 id="related">More of it</h2>
                <ul>
                  {details.related.map((one) => (
                    <li key={one.id}>
                      <Link href={mangaHref(one.id)} onClick={() => remember(one, mangaHref(one.id))}>
                        <span className="art"><Poster show={{ label: one.title, cover: { large: one.cover, extraLarge: one.cover, color: one.color } }} /></span>
                        <span className="name">{one.title}</span>
                        <span className="when">{one.year}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

/** Marking it as read, its grade, and putting it on Mt. Rushmore. */
function Yours({ id, chapters, manga, collection }: { id: number; chapters: number | null; manga: Anime | undefined; collection: ReturnType<typeof useMangaCollection> }) {
  const { shows, board, find, ranked, place, addRead, putUp, onList, readTo, want, takeOffList } = collection;
  const list = useInto() === "both" ? "list" : "reading list";
  const listed = onList(id);
  const total = chapters ?? listed?.total ?? null;
  const { bar, say, takeOut, takeDown } = useTakeOff(collection);
  const [asking, setAsking] = useState(false);
  const show = find(id);
  const isUp = show && board.four.includes(show.name);

  const isReading = listed?.episode !== undefined;
  const listHref = list === "list" ? "/watch" : "/manga/list";
  const finish = () => manga && say({ text: show ? `You finished ${manga.title}.` : `${manga.title} is marked as read.`, undo: addRead(manga) });
  const begin = () => manga && say({ text: listed ? "Moved to Reading" : `Added to your ${list}`, undo: readTo({ ...manga, ...(total && { total }) }, 0) });
  const takeOffAgain = () => manga && say({ text: `${manga.title} is off your ${list}.`, undo: takeOffList(id) });

  const goUp = (spot?: number) => {
    if (manga) say({ text: `${manga.title} is on your manga Mt. Rushmore.`, undo: putUp(manga, spot), link: { href: "/manga", text: "See it" } });
  };
  const putUpButton = <PutUpButton hasRoom={!!show && board.four.length < SPOTS} onClick={() => (board.four.length === SPOTS ? setAsking(true) : goUp())} />;
  return (
    <>
      {show
        ? <GradeControl show={show} board={board} place={place} stand={() => {}} onTakeDown={() => takeDown(show)} onForget={() => takeOut(show)} />
        : manga && !isReading && (
          <div className="keep">
            <button type="button" className="seen lead" onClick={finish}>I’ve read it</button>
            <button type="button" className="seen" onClick={() => begin()}>I’m reading it</button>
            {listed
              ? <p className="where" role="status">On your <Link href={listHref}>{list}</Link>. <button type="button" className="quiet" onClick={takeOffAgain}>Take it off</button></p>
              : <button type="button" className="seen" onClick={() => { want(manga); }}>I want to read it</button>}
          </div>
        )}
      {isReading && listed && (
        <div className="keep" data-counting>
          <EpisodeCounter title={listed.title} episode={listed.episode ?? 0} total={total} name={undefined} inAll={null} next={null} onChange={(to) => { readTo({ ...listed, ...(total && { total }) }, to); }} />
          <button type="button" className="save" onClick={finish}>{show ? "Finished it" : "Finished. Grade it"}</button>
          <Link className="seen" href={listHref}>See your {list}</Link>
          <button type="button" className="quiet" onClick={takeOffAgain}>Take it off my list</button>
        </div>
      )}
      {manga && show && !isUp && <div className="keep put-up">{putUpButton}</div>}
      {manga && (!isUp || !isReading) && (
        <p className="where">
          {!show && putUpButton}
          {show && !isReading && <button type="button" className="quiet" onClick={() => begin()}>I’m still reading it</button>}
          {show && ranked(id) && <button type="button" className="quiet" onClick={() => takeOut(show)}>Take it out of my rankings</button>}
        </p>
      )}
      {asking && manga && (
        <RushmoreDialog
          show={toMangaShow(manga)}
          four={board.four.flatMap((name) => shows.find((other) => other.name === name) ?? [])}
          onSwap={goUp}
          onClose={() => setAsking(false)}
        />
      )}
      <UndoBar {...bar} />
    </>
  );
}
