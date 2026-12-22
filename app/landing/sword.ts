/** The katana swinging into its cut, rendered in Blender by art/katana.py. */
export const FIRST = 14;
export const LAST = 35;
export const WIDTH = 1600;
export const HEIGHT = 900;
export const frame = (index: number) => `/landing/katana/${String(index).padStart(2, "0")}.webp`;

const pictures = new Map<number, HTMLImageElement>();

/** Starts loading every frame, once. */
export function loadSword() {
  if (pictures.size > 0) return;
  for (let index = FIRST; index <= LAST; index++) {
    const picture = new Image();
    picture.src = frame(index);
    pictures.set(index, picture);
  }
}

export const clearSword = (canvas: HTMLCanvasElement) => canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);

/** Draws the frame, or the closest earlier one that has loaded. */
export function drawSword(canvas: HTMLCanvasElement, at: number) {
  let index = Math.round(at);
  while (index > FIRST && !pictures.get(index)?.naturalWidth) index--;
  const picture = pictures.get(index);
  if (!picture?.naturalWidth) return;
  clearSword(canvas);
  canvas.getContext("2d")?.drawImage(picture, 0, 0, canvas.width, canvas.height);
}
