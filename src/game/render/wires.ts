import type { Pen } from "./pen";

/** Where a pole stands on screen, and pixels per metre there. */
export type Pole = { x: number; y: number; k: number };
type XY = [number, number];
/** Where each wire is tied: metres out from the pole, and up it. Matches the arms drawn on the pole. */
const TIES: XY[] = [[-0.92, 7.4], [-0.45, 7.4], [0.5, 7.4], [0.92, 7.4], [-0.9, 6.7], [0.9, 6.7], [0.1, 6.1], [-0.05, 5.8]];
/** Each wire between two poles: its ends, and the low point its curve bends toward. */
export const wirePoints = (a: Pole, b: Pole): [XY, XY, XY][] => TIES.map(([dx, up], i) => {
  const p: XY = [a.x + dx * a.k, a.y - up * a.k], q: XY = [b.x + dx * b.k, b.y - up * b.k];
  return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + (1 + (i % 3) * 0.7) * (a.k + b.k) / 2], q];
});
export function drawWires(c: Pen, a: Pole, b: Pole) {
  c.strokeStyle = "rgba(20,14,30,.85)";
  c.lineWidth = Math.max(0.7, Math.min(3, (a.k + b.k) * 0.018));
  c.beginPath();
  for (const [p, m, q] of wirePoints(a, b)) { c.moveTo(...p); c.quadraticCurveTo(...m, ...q); }
  c.stroke();
}
