import { TICKS } from "../sim/types";

/** Ticks the camera takes to drift back once the player has finished. */
export const OUTRO = 2.5 * TICKS;
/** How far back it is, 0 to 1, so many ticks after the line. */
export function pullBack(ticks: number) {
  const t = Math.max(0, Math.min(1, ticks / OUTRO));
  return t * t * (3 - 2 * t);
}
