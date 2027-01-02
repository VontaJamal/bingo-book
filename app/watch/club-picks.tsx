import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type ClubCard, clubHref, sayPace, wordsFor } from "../../lib/club";
import { countThrough, findEpisode, firstAfter, type Spot } from "../../lib/seasons";
import { sayListed } from "../../lib/watching";
import { useAccount } from "../account";
import { FindTile } from "../browse/tiles";
import { chaptersIn, stepsIn } from "../club/[id]/use-live";
import { toAnime } from "../club/pick-show";
import { When } from "../club/when";
import type { useCollection } from "../collection";
import { useMangaCollection } from "../manga/collection";
import { MangaTile } from "../manga/discover/discover";
import { SideContext, useListName } from "../side";
import type { Undoable } from "../undo-bar";
import { EpisodeCounter } from "./episode-counter";
import { useEpisodeName } from "./use-episode-name";
import type { useEpisodes } from "./use-episodes";

type Lists = ReturnType<typeof useCollection>;

/** The last answer, so coming back to the page has it right away. */
let known: { email: string; clubs: ClubCard[] } | null = null;

/** What someone's clubs are watching and reading, until they've graded it themselves. The next part of a manga comes back after a grade. */
export function useClubPicks({ hasGrade }: Pick<Lists, "hasGrade">): ClubCard[] {
  const { ranked, onList, isDue } = useMangaCollection();
  const isDone = ({ show: { id, isManga, upTo, episodes } }: ClubCard) => {
    if (!isManga) return hasGrade(id);
    const chapter = onList(id)?.episode;
    return !!ranked(id) && !isDue(id, episodes) && (chapter === undefined || (upTo !== null && chapter >= upTo));
  };
  const { status, email } = useAccount();
  const [, setAnswers] = useState(0);
  const isIn = status === "in";
  useEffect(() => {
    if (!isIn) return;
    const controller = new AbortController();
    fetch("/api/club", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        known = { email, clubs: (await response.json()) as ClubCard[] };
        setAnswers((n) => n + 1);
      })
      .catch(() => {}); // The rest of the watch list works without it.
    return () => controller.abort();
  }, [isIn, email]);
  return isIn && known?.email === email ? known.clubs.filter((club) => !isDone(club)) : [];
}

interface PickProps {
  club: ClubCard;
  lists: Lists;
  episodesOf: ReturnType<typeof useEpisodes>;
  small: string;
  onChange: (last: Undoable) => void;
}

function Pick({ club: { id, name, show, endsAt }, lists, episodesOf, small, onChange }: PickProps) {
  const { isOnWatchList, setEpisode, setSpot } = lists;
  const router = useRouter();
  const steps = stepsIn(show, lists);
  const { season, seasoned } = steps;
  const episode = steps.episode ?? undefined;
  /** The season they're on, which with every season isn't always the first. */
  const at = season?.id ?? show.id;
  const episodes = episodesOf(at);
  const total = (season ?? show).episodes ?? episodes?.total ?? null;
  const isCounting = episode !== undefined && total !== 1;
  const after = seasoned && season ? firstAfter(seasoned, season.id) : null;
  const goOn = (to: Spot | null) => { if (seasoned && to) setSpot(seasoned, to); };
  const isLast = episode !== undefined && episode === total && !after;
  const episodeName = useEpisodeName(isCounting ? episode : 0, episodes);
  const pace = sayPace(seasoned ? show.episodes : total, steps.watched, new Date(endsAt));
  const finish = () => {
    steps.finish();
    router.push(clubHref(id)); // the club asks for the grade
  };
  return (
    <li>
      <FindTile anime={toAnime(show)} from="watch" when={undefined} />
      <div className="about-pick">
        <Link className="font-bold underline underline-offset-4" href={clubHref(id)}>{name}</Link>
        {show.says !== show.title && <p>{show.says}</p>}
        <p>Finish by <When at={endsAt} /></p>
        {pace && <p>{pace}</p>}
        {season && <p>{season.label}</p>}
        {isCounting && <EpisodeCounter title={show.title} episode={episode} total={total} name={episodeName} inAll={seasoned && season && season.id !== show.id ? countThrough(seasoned, season.id, episode) : null} next={null} goesOn={after !== null} onPast={seasoned && ((past, isTyped) => goOn(isTyped ? findEpisode(seasoned, past) : after))} onChange={(next) => setEpisode(at, next)} />}
        <p className="flex flex-wrap gap-x-5">
          {episode === undefined && <button type="button" className={small} onClick={() => onChange({ text: sayListed("watching", isOnWatchList(show.id)), undo: steps.start() })}>Start watching</button>}
          <button type="button" className={small} onClick={finish}>{isLast ? "Finished. Grade it" : "I finished it"}</button>
        </p>
      </div>
    </li>
  );
}

/** The same for a manga, with the chapter they're on. */
function MangaPick({ club: { id, name, show, endsAt }, small, onChange }: Pick<PickProps, "club" | "small" | "onChange">) {
  const router = useRouter();
  const list = useListName() === "list" ? "list" : "reading list";
  const manga = useMangaCollection();
  const { episode, watched, to, isAtEnd, start, finish } = chaptersIn(show, manga);
  /** They read it, and the club only wants to know if their grade still fits. */
  const isDue = manga.isDue(show.id, show.episodes);
  const pace = sayPace(show.episodes, watched, new Date(endsAt), undefined, true);
  return (
    <SideContext value="manga">
      <li>
        <MangaTile manga={toAnime(show)} />
        <div className="about-pick">
          <Link className="font-bold underline underline-offset-4" href={clubHref(id)}>{name}</Link>
          {show.says !== show.title && <p>{show.says}</p>}
          <p>Finish by <When at={endsAt} /></p>
          {pace && <p>{pace}</p>}
          {episode !== null && <EpisodeCounter title={show.title} episode={episode} total={show.episodes} name={undefined} inAll={null} next={null} onChange={to} />}
          <p className="flex flex-wrap gap-x-5">
            {episode === null && !isDue && <button type="button" className={small} onClick={() => onChange({ text: `Added to your ${list}`, undo: start() })}>Start reading</button>}
            <button type="button" className={small} onClick={() => { if (!isDue) finish(); router.push(clubHref(id)); }}>{isDue ? "Finished. Check your grade" : isAtEnd ? "Finished. Grade it" : show.upTo === null ? "I finished it" : `I read up to chapter ${show.upTo}`}</button>
          </p>
        </div>
      </li>
    </SideContext>
  );
}

const headingOf = (picks: ClubCard[]) => {
  const isMixed = picks.some(({ show }) => show.isManga !== picks[0]!.show.isManga);
  const club = isMixed ? "club" : wordsFor(picks[0]!.show.isManga).club;
  return picks.length === 1 ? `Your ${club}’s pick` : `Your ${club}s’ picks`;
};

/** What someone's clubs are reading, for the reading list. */
export const MangaPicks = ({ picks, heading, ...rest }: { picks: ClubCard[]; heading: string } & Omit<PickProps, "club" | "lists" | "episodesOf">) => picks.length > 0 && (
  <section aria-labelledby="club-picks" className="mt-8">
    <h2 id="club-picks" className={heading}>{headingOf(picks)}</h2>
    <p className="mt-1 text-xl font-semibold">Only you see which chapter you’re on.</p>
    <ul className="club-picks">{picks.map((club) => <MangaPick key={club.id} club={club} {...rest} />)}</ul>
  </section>
);

/** What someone's clubs are watching, with the episode they're on. Nobody else sees that. */
export const ClubPicks = ({ picks, heading, ...rest }: { picks: ClubCard[]; heading: string } & Omit<PickProps, "club">) => (
  <section aria-labelledby="club-picks" className="mt-8">
    <h2 id="club-picks" className={heading}>{headingOf(picks)}</h2>
    <p className="mt-1 text-xl font-semibold">Only you see how far you are.</p>
    <ul className="club-picks">
      {picks.map((club) => club.show.isManga ? <MangaPick key={club.id} club={club} {...rest} /> : <Pick key={club.id} club={club} {...rest} />)}
    </ul>
  </section>
);
