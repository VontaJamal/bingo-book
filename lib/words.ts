import type { Saved } from "./saved-data";

/*
 * The names and reasons people type are the only words of their own that others read. This refuses what nobody
 * needs on an anime site: slurs, sexual content, threats, and ways to get someone off the site. Swearing is
 * fine, and so is a word that's just as often harmless, like "coon" in a surname. It only catches the obvious:
 * the owner can block whoever finds a way around it.
 */

export type Problem = "slur" | "sexual" | "threat" | "contact";

/** What to change, without repeating it. */
export const ADVICE: Record<Problem, string> = {
  slur: "Take out the slur, then save it again.",
  sexual: "Take out the sexual part, then save it again. Kids use this site too.",
  threat: "Take out the part about hurting someone, then save it again.",
  contact: "Take out the link or contact details, then save it again.",
};

/** Letters from other alphabets that look like these. */
const LOOKALIKES: Record<string, string> = { а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x", к: "k", і: "i", ѕ: "s", ο: "o", α: "a", ε: "e", ι: "i", κ: "k", ρ: "p" };
const DIGITS: Record<string, string> = { "0": "o", "1": "i", "!": "i", "3": "e", "4": "a", "@": "a", "5": "s", $: "s", "7": "t" };

const plain = (text: string): string =>
  text.normalize("NFKD").replace(/[\p{M}\p{Cf}]/gu, "").toLowerCase().replace(/[’‘'`]/g, "").replace(/[^\x00-\x7f]/g, (one) => LOOKALIKES[one] ?? one);
const withoutDigits = (text: string): string => text.replace(/[013457!@$]/g, (one) => DIGITS[one] ?? one);
/** "b a d" and "b.a.d" => "bad". */
const joined = (text: string): string =>
  text.replace(/(?<![\p{L}\p{N}])\p{L}(?:[\s._*-]+\p{L}){2,}(?![\p{L}\p{N}])/gu, (letters) => letters.replace(/[\s._*-]+/g, ""));

/** Also finds a word with its letters stretched. A double letter has to stay double: Niger is a country. */
const stretched = (word: string): string => word.replace(/([a-z])\1*/g, (run, letter: string) => `${letter}{${run.length},}`);
const words = (list: string[]) => new RegExp(`(?<!\\p{L})(?:${list.map(stretched).join("|")})(?!\\p{L})`, "u");
const anywhere = (list: string[]) => new RegExp(list.map(stretched).join("|"), "u");

const SLURS = [
  // Not "snigger".
  /(?<!s)n+i+g{2,}(?:e+r|a)/u,
  anywhere(["faggot", "wetback", "towelhead", "raghead", "jigaboo", "porch monkey"]),
  words(["fag", "fags", "nigg", "niggs", "kike", "kikes", "gook", "gooks", "spic", "spics", "beaner", "beaners", "chinks", "tranny", "trannies", "shemale", "shemales", "retard", "retards", "retarded", "white power", "heil hitler", "sieg heil", "gas the jews"]),
  /(?<!\d)1488(?!\d)/,
];

const SEXUAL = [
  words([
    "porn", "porno", "pornhub", "pornography", "onlyfans", "blowjob", "blowjobs", "blow job", "handjob", "handjobs", "hand job", "cumshot", "cumming", "creampie", "deepthroat", "gangbang", "dildo", "dildos",
    "pussy", "pussies", "masturbate", "masturbating", "masturbation", "jerk off", "jerking off", "jack off", "jacking off", "nudes", "lolicon", "shotacon", "pedo", "pedos",
  ]),
  /(?<!\p{L})(?:suck|ride|lick) (?:on )?(?:my|his|this|deez) (?:dick|cock|balls|nuts)(?!\p{L})/u,
  /(?<!\p{L})(?:sex with (?:me|you|kids|minors|children)|(?:wanna|want to) (?:fuck|bang) (?:you|kids|minors|children)|fuck me (?:hard|daddy))(?!\p{L})/u,
];

const THREATS = [
  /(?<!\p{L})(?:kys|kill (?:yourself|yourselves|urself|ur self|your self)|(?:hang|shoot) (?:yourself|yourselves|urself)|neck yourself|slit your wrists)(?!\p{L})/u,
  /(?<!\p{L})(?:i|we)(?: ?ll| will| am going to|m going to|m gonna|m gunna| am gonna|ma| wanna| want to) (?:\p{L}+ )?(?:kill|murder|shoot|stab|rape|strangle|hurt|beat up) (?:you|u|yall|your|ur)(?!\p{L})/u,
  /(?<!\p{L})(?:hope|wish) (?:you|u|yall|you all) (?:all )?(?:die|died|get cancer|get raped|get shot)(?!\p{L})/u,
  /(?<!\p{L})(?:rape|raping) (?:you|u|yall)(?!\p{L})/u,
];

const APP = "(?:discord|snap|snapchat|insta|instagram|ig|tiktok|twitter|telegram|whatsapp|kik|cashapp|venmo)";
const CONTACT = [
  /https?:|www\.|[\w.+-]+@[\w-]+\.\p{L}{2,}/u,
  // Endings that are also how a sentence starts, as in "so good.Live it", need more of an address after them.
  /[\p{L}\p{N}-]\.(?:com|net|org|io|gg|xyz|ru|cn|uk|ly)(?![\p{L}\p{N}])/u,
  /[\p{L}\p{N}-]\.\p{L}{2,}\/[\p{L}\p{N}]/u,
  /(?<!\p{L})\p{L}[\p{L}\p{N}-]+ ?[([]?dot[)\]]? ?(?:com|net|org|gg)(?!\p{L})/u,
  /(?<![\p{L}\p{N}])@[a-z0-9_][\w.]{2,}/u,
  new RegExp(`(?<!\\p{L})(?:my ${APP}(?: is)?(?!\\p{L})|${APP} ?[:=@]|(?:add|follow|message|find|join|hit) (?:me|us|my \\p{L}+) (?:up )?(?:on|at)(?!\\p{L})|(?:dm|text) me(?!\\p{L})|join my (?:${APP}|server)(?!\\p{L}))`, "u"),
  // A phone number, with or without a country in front.
  /(?<!\d)(?:\+?1[\s.-]*)?\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}(?!\d)|\+\d[\d\s().-]{7,}\d/,
];

/** What's wrong with something people will read, or null when it's fine. */
export function problemIn(text: string): Problem | null {
  const typed = plain(text);
  const ways = [typed, joined(typed), withoutDigits(typed), joined(withoutDigits(typed))].map((one) => one.replace(/\s+/g, " "));
  const has = (patterns: RegExp[]) => patterns.some((pattern) => ways.some((way) => pattern.test(way)));
  if (has(SLURS)) return "slur";
  if (has(SEXUAL)) return "sexual";
  if (has(THREATS)) return "threat";
  // Here a digit is a digit.
  return CONTACT.some((pattern) => pattern.test(ways[0] ?? "")) ? "contact" : null;
}

/**
 * What the server keeps: a reason with a problem is left out, and everything else is saved. Refusing it all would
 * keep that browser from ever saving again. One the account already had stays, so old ones don't disappear by themselves.
 */
export function withFineWhy(saved: Saved, had: Saved | null): Saved {
  const { board } = saved;
  const why = board?.favorite?.why;
  if (!board?.favorite || !why || why === had?.board?.favorite?.why || !problemIn(why)) return saved;
  const { why: _, ...favorite } = board.favorite;
  return { ...saved, board: { ...board, favorite } };
}
