import type { CategoryId, Filter } from "./catalog";

/** A type of show inside a category, on top of what the category asks for. */
export interface Row {
  id: string;
  name: string;
  filter: Pick<Filter, "genre_in" | "tag_in" | "search">;
  /** Shows every season and film, where the row is about one series. */
  hasAll?: true;
}

const genre = (id: string, name: string, genre: string): Row => ({ id, name, filter: { genre_in: [genre] } });
const tag = (id: string, name: string, tag: string): Row => ({ id, name, filter: { tag_in: [tag] } });

/** How many percent of voters have to agree with a row's tags. */
export const ROW_RANK = 60;

/** The first page of each is saved in data/rows.json by `npm run catalog`. */
export const ROWS: Partial<Record<CategoryId, Row[]>> = {
  shonen: [tag("martial-arts", "Martial arts", "Martial Arts"), tag("powers", "Super powers", "Super Power"), tag("demons", "Demons", "Demons"), genre("sports", "Sports", "Sports"), genre("comedy", "Funny ones", "Comedy"), genre("romance", "With romance", "Romance"), genre("dark", "Dark ones", "Horror")],
  action: [tag("martial-arts", "Martial arts", "Martial Arts"), tag("powers", "Super powers", "Super Power"), tag("guns", "Guns", "Guns"), tag("assassins", "Assassins", "Assassins"), tag("military", "Military", "Military"), tag("crime", "Crime", "Crime"), tag("superheroes", "Superheroes", "Superhero")],
  fantasy: [tag("magic", "Magic", "Magic"), tag("demons", "Demons", "Demons"), tag("dragons", "Dragons", "Dragons"), tag("dark", "Dark fantasy", "Gore"), tag("royals", "Kings and queens", "Royal Affairs"), tag("travel", "On a journey", "Travel"), genre("romance", "With romance", "Romance")],
  isekai: [tag("reborn", "Reborn in another world", "Reincarnation"), tag("games", "Inside a game", "Video Games"), genre("comedy", "Funny ones", "Comedy"), tag("dark", "Dark ones", "Tragedy"), tag("kingdom", "Running a kingdom", "Kingdom Management"), tag("villainess", "Reborn as the villain", "Villainess"), genre("cozy", "Easygoing ones", "Slice of Life"), tag("harem", "Harem", "Female Harem")],
  mecha: [{ id: "gundam", name: "Gundam", filter: { search: "Gundam" }, hasAll: true }, tag("super", "Super robots", "Super Robot"), tag("real", "Robots as war machines", "Real Robot"), tag("space", "In space", "Space"), tag("school", "Pilots in school", "School"), genre("comedy", "Funny ones", "Comedy")],
  swords: [tag("samurai", "Samurai", "Samurai"), tag("magic", "Swords and magic", "Magic"), tag("demons", "Demons", "Demons"), tag("historical", "Set in the past", "Historical"), tag("dark", "Dark ones", "Tragedy"), genre("comedy", "Funny ones", "Comedy")],
  "mind-games": [tag("death-game", "Death games", "Death Game"), tag("time", "Messing with time", "Time Manipulation"), tag("detective", "Detectives", "Detective"), tag("revenge", "Revenge", "Revenge"), tag("dystopia", "Broken societies", "Dystopian"), tag("crime", "Crime", "Crime"), genre("horror", "Scary ones", "Horror"), genre("romance", "Love gone strange", "Romance")],
  "sci-fi": [tag("space", "In space", "Space"), tag("cyberpunk", "Cyberpunk", "Cyberpunk"), tag("time", "Messing with time", "Time Manipulation"), tag("after-the-end", "After the end of the world", "Post-Apocalyptic"), tag("ai", "Artificial intelligence", "Artificial Intelligence"), tag("aliens", "Aliens", "Aliens"), genre("comedy", "Funny ones", "Comedy")],
  horror: [tag("vampires", "Vampires", "Vampire"), tag("ghosts", "Ghosts", "Ghost"), tag("zombies", "Zombies", "Zombie"), tag("gore", "Gory ones", "Gore"), tag("survival", "Staying alive", "Survival"), tag("body-horror", "Body horror", "Body Horror"), genre("mystery", "Mysteries", "Mystery"), genre("comedy", "Funny ones", "Comedy")],
  sports: [tag("football", "Soccer", "Football"), tag("basketball", "Basketball", "Basketball"), tag("baseball", "Baseball", "Baseball"), tag("volleyball", "Volleyball", "Volleyball"), tag("boxing", "Boxing", "Boxing"), tag("martial-arts", "Martial arts", "Martial Arts"), tag("cars", "Racing", "Cars"), tag("cycling", "Cycling", "Cycling"), tag("swimming", "Swimming", "Swimming"), tag("tennis", "Tennis", "Tennis")],
  romance: [genre("comedy", "Romantic comedies", "Comedy"), tag("school", "In school", "School"), tag("adults", "Grown-ups", "Primarily Adult Cast"), tag("sad", "Sad ones", "Tragedy"), tag("triangle", "Love triangles", "Love Triangle"), genre("fantasy", "With magic", "Fantasy"), tag("girls-love", "Girls' love", "Yuri"), tag("boys-love", "Boys' love", "Boys' Love")],
  "slice-of-life": [tag("cozy", "Cozy ones", "Iyashikei"), tag("school", "In school", "School"), genre("music", "Music", "Music"), tag("food", "Food", "Food"), tag("work", "At work", "Work"), tag("family", "Family", "Family Life"), genre("romance", "With romance", "Romance"), genre("supernatural", "A little magic", "Supernatural")],
  comedy: [genre("romance", "Romantic comedies", "Romance"), tag("parody", "Parodies", "Parody"), tag("absurd", "Absurd ones", "Surreal Comedy"), tag("slapstick", "Slapstick", "Slapstick"), tag("school", "In school", "School"), tag("work", "At work", "Work"), genre("action", "With fights", "Action"), tag("delinquents", "Delinquents", "Delinquents")],
};
