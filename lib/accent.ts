/*
 * The color someone picked for the site's highlights, in place of Kageville's red. The logo stays red.
 *
 * Any color can be picked, so the shades that go on the page are worked out here: moved a little lighter or
 * darker when it would get lost on the black page or the paper menu, with words on it in black or white.
 */

/** The brand's own color, which is also what everyone starts with. globals.css has it as --brand. */
export const BRAND = "#e8160c";

/** Every color is named after something in anime. What people save is the color, so a name can change. */
export const ACCENTS = [
  { name: "Kageville Red", color: BRAND },
  { name: "Turtle School Orange", color: "#ff7a1a" },
  { name: "Super Saiyan Yellow", color: "#ffcf24" },
  { name: "Survey Corps Green", color: "#2fc46b" },
  { name: "Water Breathing Teal", color: "#14b8b0" },
  { name: "Chidori Blue", color: "#1f62f0" },
  { name: "Hollow Purple", color: "#8a45f7" },
  { name: "Nezuko Pink", color: "#f0489f" },
  { name: "Fullmetal Silver", color: "#b4bac4" },
] as const;

/** Whether it's a color the way it's kept: six small digits, so nothing else ever gets into the page's styles. */
export const isColor = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/.test(value);

const PAGE = "#0b0b0d";
const PAPER = "#f3f1ea";
/** The yellow around whatever has the keyboard's focus */
const FOCUS = "#ffd84a";
const [WHITE, BLACK] = ["#ffffff", "#000000"];

const parts = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));

/** How bright a color looks, the way WCAG measures it. */
function brightness(color: string): number {
  const [red = 0, green = 0, blue = 0] = parts(color).map((part) => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** How far apart two colors are: 1 is the same, 21 is black on white. */
export function contrast(one: string, other: string): number {
  const [light = 0, dark = 0] = [brightness(one), brightness(other)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/** Moves a color toward black or white, only as far as it takes to stand out from `ground`. */
function standOut(color: string, ground: string, least: number, toward: string): string {
  const [from, to] = [parts(color), parts(toward)];
  for (let step = 0; step < 50; step++) {
    const mixed = `#${from.map((part, i) => Math.round(part + (((to[i] ?? 0) - part) * step) / 50).toString(16).padStart(2, "0")).join("")}`;
    if (contrast(mixed, ground) >= least) return mixed;
  }
  return toward;
}

export interface Shades {
  /** Behind words, and in every shape that used to be red */
  "--accent": string;
  /** Words on it */
  "--on-accent": string;
  /** Words in the color itself, on the black page */
  "--accent-text": string;
  /** Lines in the color itself, on paper */
  "--accent-on-paper": string;
  /** The keyboard's focus, on top of the color */
  "--focus-on-accent": string;
}

export function shadesOf(color: string): Shades {
  // White itself would be gone on the paper menu, and so would the black words on a dark one on a phone.
  const accent = standOut(standOut(color, PAPER, 1.25, BLACK), PAGE, 3.7, WHITE);
  // White is what the red has, so it stays for as long as it can be read.
  const on = contrast(accent, WHITE) >= 4.5 ? WHITE : BLACK;
  return {
    "--accent": accent,
    "--on-accent": on,
    "--accent-text": standOut(accent, PAGE, 5.5, WHITE),
    "--accent-on-paper": standOut(accent, PAPER, 3, BLACK),
    "--focus-on-accent": contrast(accent, FOCUS) >= 3 ? FOCUS : on,
  };
}
