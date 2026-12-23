import { TICKS, type Rider } from "../sim/types";

/** Ticks the camera takes to drift back once the player has finished. */
export const OUTRO = 2.5 * TICKS;
/** How far back it is, 0 to 1, so many ticks after the line. */
export function pullBack(ticks: number) {
  const t = Math.max(0, Math.min(1, ticks / OUTRO));
  return t * t * (3 - 2 * t);
}
/** The same for whichever way the player's race ended: over the line, under arrest, or in a heap. */
export const cameraBack = (p: Pick<Rider, "mode" | "modeTicks">, alpha: number) => (p.mode === "riding" || p.mode === "crashed" ? 0 : pullBack(p.modeTicks - 1 + alpha));
