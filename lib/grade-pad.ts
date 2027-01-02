export interface Point {
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

/** The size of the cover that hangs from the pointer. */
export const GHOST = { width: 104, height: 156 };
/** Between the cover and the grades it stays clear of. */
export const GAP = 14;
/** Between the grades and the edge of the window. */
const MARGIN = 8;

const UPRIGHT = { width: 300, height: 504 };
const SIDEWAYS = { width: 660, height: 192 };

/** Where every grade opens while a cover is dragged, and which side of them the cover waits on. */
export interface Pad extends Point, Size {
  /** Upright has a line for each letter. Sideways has a column for each. */
  shape: "upright" | "sideways";
  coverOn: "left" | "right" | "above" | "below";
}

const between = (low: number, value: number, high: number): number => Math.max(low, Math.min(value, high));

/**
 * Right beside where the cover was picked up, so that no grade is far away. A cover from Mt. Rushmore
 * gets them along the bottom, or they'd hide the spots next to it.
 */
export function padFor(from: Point, screen: Size, isFromFour: boolean): Pad {
  const besideX = GHOST.width / 2 + GAP;
  const besideY = GHOST.height / 2 + GAP;
  const { width } = UPRIGHT;
  const height = Math.min(UPRIGHT.height, screen.height - 2 * MARGIN);
  const isLeftFree = from.x - besideX - width >= MARGIN;
  if (!isFromFour && (isLeftFree || from.x + besideX + width <= screen.width - MARGIN)) {
    return {
      shape: "upright",
      coverOn: isLeftFree ? "right" : "left",
      x: isLeftFree ? from.x - besideX - width : from.x + besideX,
      y: between(MARGIN, from.y - height / 2, screen.height - MARGIN - height),
      width,
      height,
    };
  }
  const wide = Math.min(SIDEWAYS.width, screen.width - 2 * MARGIN);
  const bottom = screen.height - MARGIN - SIDEWAYS.height;
  const isBottomFree = from.y + besideY <= bottom;
  return {
    shape: "sideways",
    coverOn: isBottomFree ? "above" : "below",
    x: between(MARGIN, from.x - wide / 2, screen.width - MARGIN - wide),
    y: isBottomFree ? bottom : MARGIN,
    width: wide,
    height: SIDEWAYS.height,
  };
}

/** Where the cover goes for a pointer. Over the grades it waits on its side of them, so they can all be read. */
export function clearOf(pad: Pad, { x, y }: Point): Point {
  const left = pad.x - GAP - GHOST.width / 2;
  const right = pad.x + pad.width + GAP + GHOST.width / 2;
  const above = pad.y - GAP - GHOST.height / 2;
  const below = pad.y + pad.height + GAP + GHOST.height / 2;
  if (x <= left || x >= right || y <= above || y >= below) return { x, y };
  switch (pad.coverOn) {
    case "left": return { x: left, y };
    case "right": return { x: right, y };
    case "above": return { x, y: above };
    case "below": return { x, y: below };
  }
}
