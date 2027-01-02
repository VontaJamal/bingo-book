import type { Anime } from "../../lib/catalog";
import { outIn, type Season, sumEpisodes, toAnime } from "../../lib/seasons";
import { showOf, useSeasons } from "../use-seasons";
import { sayEpisodes } from "./pick-show";

/** What a club watches: an anime, which is one season, or every season of its show. Or what it reads: a manga, up to a chapter unless it's all of it. */
export interface Choice { anime: Anime; isWhole: boolean; upTo: number | null }

/** What the show is called without a season, once that's known. */
export const nameIn = ({ id, title }: Pick<Anime, "id" | "title">): string => showOf(id)?.name ?? title;

/** Asks which season it is, only for a show that has more than one out. `isKept` is for a show someone wrote about: then it can only still be every season, or the first one. */
export function SeasonBoxes({ value, isKept = false, onChange }: { value: Choice; isKept?: boolean; onChange: (next: Choice) => void }) {
  useSeasons();
  const show = showOf(value.anime.id);
  if (!show) return null;
  const first = show.seasons[0]!;
  // One that isn't out yet is only here when that's what they picked.
  const seasons = show.seasons.filter((one) => one.starts === undefined || one.id === value.anime.id).filter(({ id }) => !isKept || id === value.anime.id);
  const hasWhole = outIn(show).length > 1 && first.starts === undefined && (!isKept || value.anime.id === first.id);
  if (seasons.length + Number(hasWhole) < 2) return null;
  const box = (key: string, label: string, about: (string | null)[], isOn: boolean, next: Choice) => (
    <label key={key}>
      <input type="radio" name="season" value={key} checked={isOn} onChange={() => onChange(next)} />
      <span><strong>{label}</strong>{about.filter(Boolean).map((line) => <small key={line}>{line}</small>)}</span>
    </label>
  );
  const ofSeason = (season: Season) => box(`${season.id}`, season.label, [season.subtitle, sayEpisodes(season.episodes)], !value.isWhole && season.id === value.anime.id, { anime: toAnime(season), isWhole: false, upTo: null });
  return (
    <fieldset className="which-season">
      <legend>What are you watching?</legend>
      {seasons.map(ofSeason)}
      {hasWhole && box("all", "Every season", [sayEpisodes(sumEpisodes(outIn(show)))], value.isWhole, { anime: toAnime(first), isWhole: true, upTo: null })}
    </fieldset>
  );
}
