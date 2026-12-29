import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type ClubCard, clubHref, sayPace } from "../../lib/club";
import { sayListed } from "../../lib/watching";
import { useAccount } from "../account";
import { FindTile } from "../browse/tiles";
import { toAnime } from "../club/pick-show";
import { When } from "../club/when";
import type { useCollection } from "../collection";
import type { Undoable } from "../undo-bar";
import { EpisodeCounter } from "./episode-counter";
import { useEpisodeName } from "./use-episode-name";
import type { useEpisodes } from "./use-episodes";

type Lists = ReturnType<typeof useCollection>;

/** The last answer, so coming back to the page has it right away. */
let known: { email: string; clubs: ClubCard[] } | null = null;

/** What someone's clubs are watching, until they've graded it themselves. */
export function useClubPicks({ hasGrade }: Pick<Lists, "hasGrade">): ClubCard[] {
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
  return isIn && known?.email === email ? known.clubs.filter(({ show }) => !hasGrade(show.id)) : [];
}

interface PickProps {
  club: ClubCard;
  lists: Lists;
  episodesOf: ReturnType<typeof useEpisodes>;
  small: string;
  onChange: (last: Undoable) => void;
}

function Pick({ club: { id, name, show, endsAt }, lists, episodesOf, small, onChange }: PickProps) {
  const { episodeOf, isOnWatchList, startWatching, setEpisode, setStatus } = lists;
  const router = useRouter();
  const anime = toAnime(show);
  const episode = episodeOf(show.id);
  const episodes = episodesOf(show.id);
  const total = show.episodes ?? episodes?.total ?? null;
  const isCounting = episode !== undefined && total !== 1;
  const episodeName = useEpisodeName(isCounting ? episode : 0, episodes);
  const pace = sayPace(total, episode ?? 0, new Date(endsAt));
  const finish = () => {
    setStatus([anime], "seen");
    router.push(clubHref(id)); // the club asks for the grade
  };
  return (
    <li>
      <FindTile anime={anime} from="watch" when={undefined} />
      <div className="about-pick">
        <Link className="font-bold underline underline-offset-4" href={clubHref(id)}>{name}</Link>
        <p>Finish by <When at={endsAt} /></p>
        {pace && <p>{pace}</p>}
        {isCounting && <EpisodeCounter title={show.title} episode={episode} total={total} name={episodeName} inAll={null} next={null} onChange={(next) => setEpisode(show.id, next)} />}
        <p className="flex flex-wrap gap-x-5">
          {episode === undefined && <button type="button" className={small} onClick={() => onChange({ text: sayListed("watching", isOnWatchList(show.id)), undo: startWatching(anime) })}>Start watching</button>}
          <button type="button" className={small} onClick={finish}>{episode !== undefined && episode === total ? "Finished. Grade it" : "I finished it"}</button>
        </p>
      </div>
    </li>
  );
}

/** What someone's clubs are watching, with the episode they're on. Nobody else sees that. */
export const ClubPicks = ({ picks, heading, ...rest }: { picks: ClubCard[]; heading: string } & Omit<PickProps, "club">) => (
  <section aria-labelledby="club-picks" className="mt-8">
    <h2 id="club-picks" className={heading}>{picks.length === 1 ? "Your anime club’s pick" : "Your anime clubs’ picks"}</h2>
    <p className="mt-1 text-xl font-semibold">Only you see which episode you’re on.</p>
    <ul className="club-picks">
      {picks.map((club) => <Pick key={club.id} club={club} {...rest} />)}
    </ul>
  </section>
);
