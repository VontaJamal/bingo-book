/** The kinds of news people come for. Everything else is left out. */
export const KINDS = {
  trailer: "New trailer",
  season: "New season",
  film: "New film",
  anime: "New anime",
  manga: "New manga",
} as const;
export type Kind = keyof typeof KINDS;

/** About anime, but not about something new to watch or read. */
const OTHER = new RegExp(
  [
    "recaps?", "rankings?", "box office", "billion", "million", "revenue", "sales", "puzzles?", "quiz", "interview", "reviews?", "watch order", "preview$",
    "episode \\d+", "^(?:the )?\\d+ (?:best|most|weakest|strongest|anime|manga|new)", "ranked", "explained", "disappoint(?:s|ing)?", "every", "fans", "stage play", "exhibition", "figures?", "trading cards?", "birthdays?", "(?:mobile|smartphone|video|console) games?", "rumble",
    "games? (?:adds|reveals|launches|gets|ends|announces)", "hiatus", "dies", "passes away", "manga (?:platform|app|ai|ends)", "novel ends", "(?:u\\.?s\\.?|uk) theaters", "in india", "explains", "rights", "studio tour", "cafe",
    // Opinions: "Needs to Avoid Its Biggest Mistake".
    "(?:needs?|has|have) to", "should(?:n['’]t)? (?:be|have|avoid|learn|follow|copy)", "mistakes?", "(?:best|worst|biggest|greatest|smartest)(?: \\S+){0,2} (?:ideas?|problems?|tricks?|tropes?)", "proves", "better than",
  ].map((words) => `\\b${words}(?!\\w)`).join("|"),
  "i",
);
const TRAILER = /\b(?:trailers?|teasers?|promo|promotional video|pv)\b(?! visual)/i;
const NEWS = /\b(?:announce[sd]?|reveals?|gets?|premieres?|debuts?|opens?|opening|starts?|airs?|broadcasts?|returns?|release[sd]?|launch(?:es)?|confirm(?:s|ed)?|title|revived|dated|begins?|coming|stream|green-?lit)\b/i;
const FILM = /\b(?:movies?|films?)\b/i;
const SEASON = /\b(?:seasons?|cour|sequel|reboot|(?:2nd|3rd|\dth|second|third|final) part|part \d)\b/i;
const ADAPTED = /\banime (?:adaptation|project)\b/i;
const ANIME = /\banime announced\b|\bnew anime\b|\bgets (?:\S+ ){0,2}anime\b|\banime\b.*\b(?:release date|premiere|debut|broadcast)/i;
const MANGA = /\b(?:launch(?:es)?|starts?|begins?|debuts?|gets?|new|returns?|release)\b.*\b(?:manga|manhwa|webtoon|one-shot)\b|\b(?:manga|manhwa|webtoon|one-shot)\b.*\b(?:launch(?:es)?|starts?|begins?|debuts?|returns?|release|licensed)\b/i;
/** Casting and songs aren't news by themselves. */
const SMALL = /\b(?:cast|casts|staff|songs?|visuals?|artists?|commercials?|illustration)\b/i;
const BIG = /\b(?:premieres?|debuts?|release|announced|gets|20\d\d)\b/i;

/** What a headline is about, or null when it isn't one of the kinds people come for. */
export function kindOf(headline: string): Kind | null {
  if (OTHER.test(headline)) return null;
  if (TRAILER.test(headline)) return "trailer";
  if (!NEWS.test(headline) && !/\bnew\b/i.test(headline)) return null;
  if (SMALL.test(headline) && !BIG.test(headline)) return null;
  if (FILM.test(headline)) return "film";
  if (ADAPTED.test(headline) && !/\breboot\b/i.test(headline)) return "anime";
  if (SEASON.test(headline)) return "season";
  // "Gets a manga" and "gets an anime" can both be in one headline. What it gets is the news.
  if (/\bgets\b.*\bmanga\b/i.test(headline)) return "manga";
  if (ANIME.test(headline)) return "anime";
  return MANGA.test(headline) ? "manga" : null;
}
