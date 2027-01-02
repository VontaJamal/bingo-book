/** The ways to open the board that are being compared. The try-out page sets it. */
export type Opening = "slide" | "hand" | "glide";
export const opening = (): Opening => (globalThis as { opening?: Opening }).opening ?? "slide";
