import { BRAND } from "../../lib/accent";
import { isPicture } from "../../lib/cover";
import { LOGO } from "../../lib/logo";
import { crop, type Fours, type PictureKind, type PictureShow, wrap } from "../../lib/picture";

/** As tall as a post can be on most apps. It also fits in a message and in a story. */
export const SIZE = { width: 1080, height: 1350 };

const EDGE = 48;
const FOOT = 1252;
const [INK, PAPER] = ["#0b0b0d", "#f3f1ea"];
const ANTON = "Anton, Impact, sans-serif";
const BARLOW = '"Barlow Condensed", "Arial Narrow", sans-serif';

/** Where the face is on covers that would lose it. board.css has the same ones. */
const AT: Record<number, readonly [number, number]> = { 206814: [1, 0.22], 392: [0, 0.14] };
const SLOW_MS = 12_000;

type Pen = CanvasRenderingContext2D;
interface Box { x: number; y: number; width: number; height: number }

/** Covers that are in already, so picking another picture doesn't wait for them again. */
const loaded = new Map<string, Promise<HTMLImageElement>>();

/**
 * A cover that may be drawn and saved. The browser only allows that for one it asked for this way, and it would take
 * the one the page shows from its cache, so this has an address of its own.
 */
function load(url: string): Promise<HTMLImageElement> {
  const before = loaded.get(url);
  if (before) return before;
  const coming = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    const timer = setTimeout(() => reject(new Error("slow")), SLOW_MS);
    image.crossOrigin = "anonymous";
    image.onload = () => { clearTimeout(timer); resolve(image); };
    image.onerror = () => { clearTimeout(timer); reject(new Error("missing")); };
    image.src = `${url}?picture`;
  });
  loaded.set(url, coming);
  coming.catch(() => loaded.delete(url));
  return coming;
}

/** Null when it has no cover. Throws when it has one that won't load. */
async function coverOf({ cover }: PictureShow): Promise<HTMLImageElement | null> {
  const [big, small = big] = [cover?.extraLarge, cover?.large].filter(isPicture);
  return big && small ? load(big).catch(() => load(small)) : null;
}

function cut(pen: Pen, { x, y, width, height }: Box, left: number, right: number) {
  pen.beginPath();
  pen.moveTo(x + left, y);
  pen.lineTo(x + width, y);
  pen.lineTo(x + width - right, y + height);
  pen.lineTo(x, y + height);
  pen.closePath();
}

/** Writes with the top of the capitals at `y`, and says how tall they are. */
function write(pen: Pen, text: string, x: number, y: number, size: number, font = `400 ${size}px ${ANTON}`): number {
  pen.font = font;
  const tall = pen.measureText("H").actualBoundingBoxAscent;
  pen.fillText(text, x, y + tall);
  return tall;
}

/** The biggest size, up to `most`, at which it fits. */
function fit(pen: Pen, text: string, width: number, most: number): number {
  pen.font = `400 ${most}px ${ANTON}`;
  return Math.min(most, Math.floor((most * width) / pen.measureText(text).width));
}

/** The manga side's paper, with its dots. */
function paper(pen: Pen, top: number, slope: number) {
  pen.save();
  pen.beginPath();
  pen.moveTo(0, top + slope);
  pen.lineTo(SIZE.width, top);
  pen.lineTo(SIZE.width, SIZE.height);
  pen.lineTo(0, SIZE.height);
  pen.clip();
  pen.fillStyle = PAPER;
  pen.fillRect(0, top, SIZE.width, SIZE.height - top);
  pen.fillStyle = "#0b0b0d16";
  for (let y = top; y < SIZE.height; y += 12) for (let x = 6; x < SIZE.width; x += 12) pen.fillRect(x, y, 3, 3);
  pen.restore();
}

/** A cover in black and white, like on the manga side. Not every browser can do that while drawing, so it's worked out here. */
function inInk(image: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  pen.drawImage(image, 0, 0);
  const pixels = pen.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
    data[i] = data[i + 1] = data[i + 2] = (gray - 128) * 1.3 + 128;
  }
  pen.putImageData(pixels, 0, 0);
  return canvas;
}

/** Focus lines, for a show without a cover. */
function lines(pen: Pen, { x, y, width, height }: Box) {
  pen.fillStyle = PAPER;
  pen.fillRect(x, y, width, height);
  pen.fillStyle = INK;
  const far = width + height;
  for (let i = 0; i < 44; i++) {
    const turn = (i / 44) * Math.PI * 2;
    const near = width * (0.3 + 0.08 * (i % 3));
    pen.beginPath();
    pen.moveTo(x + width / 2 + Math.cos(turn) * near, y + height * 0.36 + Math.sin(turn) * near);
    for (const side of [-0.02, 0.02]) pen.lineTo(x + width / 2 + Math.cos(turn + side) * far, y + height * 0.36 + Math.sin(turn + side) * far);
    pen.fill();
  }
}

interface Look {
  /** How many next to each other */
  across: number;
  slant: number;
  rule: number;
  text: number;
  /** On the paper, so its lines are black. */
  isPaper: boolean;
  /** Says on each cover which kind it is. */
  saysKind?: boolean;
}

function four(pen: Pen, shows: PictureShow[], covers: (HTMLImageElement | null)[], area: Box, { across, slant, rule, text, isPaper, saysKind }: Look) {
  const [page, line] = isPaper ? [PAPER, INK] : [INK, PAPER];
  const gap = 12;
  const down = Math.ceil(shows.length / across);
  const width = (area.width + (across - 1) * (slant - gap)) / across;
  const height = (area.height - (down - 1) * gap) / down;
  shows.forEach((show, i) => {
    const column = i % across;
    const box = { x: area.x + column * (width - slant + gap), y: area.y + Math.floor(i / across) * (height + gap), width, height };
    // The outer sides are straight, so the four line up with everything else.
    const left = column === 0 ? 0 : slant;
    const right = column === across - 1 ? 0 : slant;
    pen.fillStyle = line;
    cut(pen, box, left, right);
    pen.fill();
    const inner = { x: box.x + rule, y: box.y + rule, width: width - 2 * rule, height: height - 2 * rule };
    pen.save();
    cut(pen, inner, left, right);
    pen.clip();
    const cover = covers[i];
    if (cover) {
      const from = crop({ width: cover.naturalWidth, height: cover.naturalHeight }, inner, AT[show.cover?.id ?? 0] ?? [0.5, 0.14]);
      pen.drawImage(show.isManga ? inInk(cover) : cover, from.x, from.y, from.width, from.height, inner.x, inner.y, inner.width, inner.height);
    } else lines(pen, inner);
    pen.restore();

    // Its name
    const pad = text * 0.42;
    pen.font = `400 ${text}px ${ANTON}`;
    const room = width - right - 2 * (rule + 10) - 2 * pad;
    const said = wrap(show.label.toUpperCase(), room, 3, (words) => pen.measureText(words).width);
    const tall = pen.measureText("H").actualBoundingBoxAscent;
    const step = tall + text * 0.3;
    const plate = { x: box.x + rule + 10, width: Math.max(...said.map((words) => pen.measureText(words).width)) + 2 * pad, height: said.length * step - text * 0.3 + 2 * pad, y: 0 };
    plate.y = box.y + height - rule - 12 - plate.height;
    pen.fillStyle = line;
    pen.fillRect(plate.x - 3, plate.y - 3, plate.width + 6, plate.height + 6);
    pen.fillStyle = page;
    pen.fillRect(plate.x, plate.y, plate.width, plate.height);
    pen.fillStyle = line;
    said.forEach((words, at) => write(pen, words, plate.x + pad, plate.y + pad + at * step, text));

    if (saysKind) {
      const kind = show.isManga ? "Manga" : "Anime";
      const font = `700 32px ${BARLOW}`;
      pen.font = font;
      const wide = pen.measureText(kind).width + 36;
      const tag = { x: box.x + width - rule - 14 - wide, y: box.y + rule + 14, width: wide, height: 44 };
      pen.fillStyle = INK;
      cut(pen, tag, 7, 7);
      pen.fill();
      pen.fillStyle = PAPER;
      write(pen, kind, tag.x + 18, tag.y + 11, 32, font);
    }
  });
}

function logo(pen: Pen, x: number, y: number, width: number) {
  const scale = width / LOGO.box.width;
  pen.save();
  pen.translate(x - LOGO.box.x * scale, y - LOGO.box.y * scale);
  pen.scale(scale, scale);
  // Paper around it on black, and black around it on paper: whichever the page's own line is.
  pen.fill(new Path2D(LOGO.edge));
  pen.fillStyle = BRAND;
  pen.fill(new Path2D(LOGO.slab));
  const letters = new Path2D(LOGO.letters);
  pen.strokeStyle = INK;
  pen.lineWidth = 10;
  pen.miterLimit = 3;
  pen.stroke(letters);
  pen.fillStyle = PAPER;
  pen.fill(letters);
  pen.restore();
}

export interface Drawn {
  file: File;
  /** The same picture, for showing it on the page. */
  src: string;
  /** How many covers wouldn't load. */
  missing: number;
}

const readAsUrl = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as string);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

/** Draws someone's fours, under their name. It all happens in their browser: nothing is sent or kept. */
export async function drawPicture(kind: PictureKind, fours: Fours, name: string): Promise<Drawn> {
  const shows = kind === "both" ? [...fours.anime, ...fours.manga] : fours[kind];
  const [found] = await Promise.all([
    Promise.allSettled(shows.map(coverOf)),
    document.fonts.load(`400 40px ${ANTON}`),
    document.fonts.load(`700 40px ${BARLOW}`),
  ]);
  const covers = found.map((one) => (one.status === "fulfilled" ? one.value : null));

  const canvas = document.createElement("canvas");
  Object.assign(canvas, SIZE);
  const pen = canvas.getContext("2d")!;
  const isPaper = kind === "manga";
  const line = isPaper ? INK : PAPER;
  const wide = SIZE.width - 2 * EDGE;
  pen.fillStyle = INK;
  pen.fillRect(0, 0, SIZE.width, SIZE.height);
  if (isPaper) paper(pen, 0, 0);

  // Who it's from, on their own color
  const style = getComputedStyle(document.documentElement);
  const size = fit(pen, name.toUpperCase(), wide - 60, 50);
  pen.font = `400 ${size}px ${ANTON}`;
  const slab = { x: EDGE, y: EDGE, width: pen.measureText(name.toUpperCase()).width + 60, height: 74 };
  pen.fillStyle = style.getPropertyValue("--accent").trim() || BRAND;
  cut(pen, slab, 12, 12);
  pen.fill();
  pen.fillStyle = style.getPropertyValue("--on-accent").trim() || "#fff";
  const tall = pen.measureText("H").actualBoundingBoxAscent;
  write(pen, name.toUpperCase(), slab.x + 30, slab.y + (slab.height - tall) / 2, size);

  const title = kind === "ever" ? "FOUR FAVORITES EVER" : kind === "manga" ? "MANGA MT. RUSHMORE" : "MT. RUSHMORE";
  pen.fillStyle = line;
  const titleSize = fit(pen, title, wide, 108);
  const under = 146 + write(pen, title, EDGE, 146, titleSize);

  if (kind === "both") {
    const row = { across: 4, slant: 40, rule: 4, text: 25 };
    const head = 40;
    const split = 761;
    paper(pen, split - 24, 34);
    const top = under + 34;
    const size = split - 46 - (top + head + 18);
    for (const [i, side] of (["anime", "manga"] as const).entries()) {
      const y = i === 0 ? top : split + 32;
      pen.fillStyle = i === 0 ? PAPER : INK;
      const below = y + write(pen, side.toUpperCase(), EDGE, y, head) + 16;
      four(pen, fours[side], covers.slice(i * 4, i * 4 + 4), { x: EDGE, y: below, width: wide, height: i === 0 ? size : FOOT - 24 - below }, { ...row, isPaper: i === 1 });
    }
  } else {
    const top = under + 34;
    four(pen, shows, covers, { x: EDGE, y: top, width: wide, height: FOOT - 24 - top }, { across: 2, slant: 56, rule: 6, text: 38, isPaper, saysKind: kind === "ever" });
  }

  const isOnPaper = isPaper || kind === "both";
  pen.fillStyle = isOnPaper ? INK : PAPER;
  logo(pen, EDGE, FOOT, 200);
  pen.fillStyle = isOnPaper ? INK : PAPER;
  pen.textAlign = "right";
  write(pen, "kageville.com", SIZE.width - EDGE, FOOT + 20, 36, `700 36px ${BARLOW}`);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The browser couldn't make the picture.");
  const file = new File([blob], "mt-rushmore.png", { type: "image/png" });
  return { file, src: await readAsUrl(file), missing: found.filter(({ status }) => status === "rejected").length };
}
