import type { Pen } from "./pen";

/** Each bike's rear tyre as drawn: wheel radius, half its width, and how much shows below the plate or mudguard, in metres. */
export const TYRES: Record<string, { r: number; w: number; top: number }> = {
  player: { r: 0.39, w: 0.09, top: 0.4 }, hero: { r: 0.39, w: 0.09, top: 0.4 }, police: { r: 0.39, w: 0.09, top: 0.27 }, thule: { r: 0.39, w: 0.09, top: 0.27 }, baje: { r: 0.39, w: 0.09, top: 0.27 }, dai: { r: 0.39, w: 0.09, top: 0.27 },
  chiya: { r: 0.29, w: 0.08, top: 0.27 }, momo: { r: 0.29, w: 0.08, top: 0.27 }, yeti: { r: 0.425, w: 0.09, top: 0.7 },
};
/** How far each pose is drawn tipped over, in radians; leans follow their number. */
const TIPPED: Record<string, number> = { stagger: 0.24, "punch-0": 0.1, "punch-1": -0.02, "punch-2": -0.12, "kick-0": 0.1, "kick-1": 0.16, "kick-2": 0.2, "cheer-0": 0.03, "cheer-1": -0.03 };
const tipped = (pose: string): number | null => (pose.startsWith("lean") ? -Number(pose.slice(4)) * 0.24 : TIPPED[pose] ?? (pose.endsWith("h") ? (tipped(pose.slice(0, -1))! + tipped(pose.slice(0, -2) + (Number(pose.slice(-2, -1)) + 1))!) / 2 : null) ?? (/^(lathi|chain|umbrella)-/.test(pose) ? [0.12, 0, -0.14][Number(pose.slice(-1))] : null));

/** Where a point on the upright bike, in metres right of and above its foot, is in a drawing; and how far it is turned, clockwise. */
export function onBike(frame: string, flip: boolean, turn: number, x: number, y: number) {
  const pose = frame.split("/")[1], m = flip ? -1 : 1, tip = -(pose === undefined ? 0 : tipped(pose) ?? 0);
  // Tipped about a point just under the road, like the tyre, then mirrored, then turned about its foot.
  const px = m * (m * x * Math.cos(tip) + (y + 0.1) * Math.sin(tip)), py = (y + 0.1) * Math.cos(tip) - m * x * Math.sin(tip) - 0.1;
  return { x: px * Math.cos(turn) + py * Math.sin(turn), y: py * Math.cos(turn) - px * Math.sin(turn), turn: turn + m * tip };
}

/** Angle between one row of tread and the next; every fourth carries a light stripe. */
export const STEP = Math.PI / 6;
/** Radians a second the tread seems to turn at: true to start with, then held where the eye can still follow it. */
export const roll = (speed: number) => 13 * (1 - Math.exp(-speed / 11));
/** The rows of tread on the near half of the wheel: height of each above the road, and how tall it looks. */
export function treads(phase: number, r: number) {
  const out: { k: number; y: number; h: number; stripe: boolean }[] = [];
  for (let k = Math.ceil(-phase / STEP); ; k++) {
    const a = k * STEP + phase - Math.PI / 2;
    if (a >= Math.PI / 2) return out;
    out.push({ k, y: r + r * Math.sin(a), h: r * 0.24 * Math.cos(a) + 0.008, stripe: ((k % 4) + 4) % 4 === 0 });
  }
}

/** The tyre itself is in the drawing; only the turning of its tread is added. */
const DAY = ["rgba(10,6,10,.6)", "rgba(176,150,128,.3)"], NIGHT = ["rgba(4,3,8,.6)", "rgba(84,80,108,.3)"];
/** Paint turning tread over the still tyre of a rider standing at (x, y). */
export function drawTyre(c: Pen, frame: string, x: number, y: number, scale: number, flip: boolean, turn: number, phase: number, blur: number, night: boolean) {
  const [look, pose] = frame.split("/"), t = TYRES[look], lean = pose === undefined ? null : tipped(pose);
  if (!t || lean === null || scale < 16) return;
  const [knob, light] = night ? NIGHT : DAY, k = scale;
  c.save();
  c.translate(x, y); c.rotate(turn); if (flip) c.scale(-1, 1);
  c.translate(0, 0.1 * k); c.rotate(-lean);
  for (const q of treads(phase, t.r)) {
    const h = q.h * (1 + blur * 0.7), low = Math.max(0.035, q.y - h / 2), high = Math.min(t.top, q.y + h / 2);
    if (high <= low) continue;
    c.fillStyle = q.stripe ? light : knob;
    if (q.stripe) c.fillRect(-t.w * 0.92 * k, -high * k, t.w * 1.84 * k, (high - low) * k * 0.6);
    else { const shift = q.k % 2 ? 0.12 : 0; for (const s of [-1, 1]) c.fillRect((s < 0 ? -0.85 + shift : 0.13 + shift) * t.w * k, -high * k, t.w * 0.6 * k, (high - low) * k); }
  }
  c.restore();
}
