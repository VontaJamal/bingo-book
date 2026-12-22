/** The katana turning in the light, rendered in Blender by art/katana.py. The last frame is where it cuts. */
const FRAMES = 36;
export const LAST = FRAMES - 1;
export const WIDTH = 1600;
export const HEIGHT = 900;
export const frame = (index: number) => `/landing/katana/${String(index).padStart(2, "0")}.webp`;

const pictures: HTMLImageElement[] = [];

/** Starts loading every frame, once. */
export function loadSword() {
  if (pictures.length > 0) return;
  for (let index = 0; index < FRAMES; index++) {
    const picture = new Image();
    picture.src = frame(index);
    pictures.push(picture);
  }
}

export const clearSword = (canvas: HTMLCanvasElement) => canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);

/** Draws the frame, or the closest earlier one that has loaded. */
export function drawSword(canvas: HTMLCanvasElement, at: number) {
  let index = Math.round(at);
  while (index > 0 && !pictures[index]?.naturalWidth) index--;
  const picture = pictures[index];
  if (!picture?.naturalWidth) return;
  clearSword(canvas);
  canvas.getContext("2d")?.drawImage(picture, 0, 0, canvas.width, canvas.height);
}
