import frames from "../assets/atlas.json";
import { RIVALS } from "../data/rivals";
import { moveOf } from "../sim/combat";
import { TUMBLE } from "../sim/riding";
import type { Rider, Vehicle } from "../sim/types";

/** x, y, width, height, anchor x, anchor y (from the frame's top-left), pixels per metre. */
type Frame = [number, number, number, number, number, number, number];
const ATLAS = frames as unknown as Record<string, Frame>;

let sheet: CanvasImageSource | null = null;
export const setSheet = (img: CanvasImageSource) => { sheet = img; };

export function lookOf(id: string): string {
  if (id === "player") return "player";
  if (id.startsWith("police")) return "police";
  return RIVALS[Number(id.split("-")[1])].look;
}

export function riderFrame(r: Rider, tick: number): string {
  const look = lookOf(r.id);
  if (r.mode === "busted") return `${look}/caught`;
  if (r.mode === "crashed" || r.mode === "wrecked") {
    if (r.starting) return `${look}/start-${Math.floor(r.starting / 11) % 2}`;
    if (r.modeTicks >= TUMBLE) return `${look}/run-${Math.floor(r.modeTicks / 6) % 4}`;
    return `${look}/tumble-${Math.min(3, Math.floor(r.modeTicks / 12))}`;
  }
  const m = moveOf(r);
  if (r.attack && m) {
    const kind = r.attack.kind === "weapon" ? r.weapon : r.attack.kind;
    const t = r.attack.tick, hit = m.windup;
    if (t < hit * 0.65) return `${look}/${kind}-0`; // draw back
    if (t < hit) return `${look}/${kind}-1`; // swing through
    if (t < hit + m.active + m.recovery * 0.3) return `${look}/${kind}-2`; // connect
    if (t < hit + m.active + m.recovery * 0.6) return `${look}/${kind}-1`; // recover
  }
  if ((r.cheerTicks > 0 && r.cheerTicks <= 55) || (r.mode === "finished" && r.modeTicks < 100)) return `${look}/cheer-${Math.floor((r.cheerTicks + r.modeTicks) / 9) % 2}`;
  if (tick - r.lastHitTick < 14) return `${look}/stagger`;
  return `${look}/lean${Math.round(Math.max(-1, Math.min(1, r.lean)) * 2)}`;
}

/** The thrown bike: cartwheeling while it moves, then flat on its side. */
export const bikeFrame = (r: Rider) => `${lookOf(r.id)}/bike-${r.fallen && (r.fallen.speed > 7 || r.fallen.y > 0.4) ? 1 + (Math.floor(r.modeTicks / 7) % 3) : 0}`;

/** Attack art faces right; a struck rider reels away from the blow. */
export const riderFlip = (r: Rider) => (r.attack ? r.attack.side === -1 : r.vx < -0.4);

/** How far into a blow the rider is: power peaks at contact, arc marks the visible swoosh. */
export function swingOf(r: Rider): { side: number; power: number; arc: boolean } | undefined {
  const m = moveOf(r);
  if (!r.attack || !m) return undefined;
  const after = r.attack.tick - m.windup;
  const power = after < 0 ? Math.max(0, 1 + after / 5) : Math.max(0, 1 - after / (m.active + m.recovery * 0.5));
  return { side: r.attack.side, power, arc: after >= -3 && after < 7 && r.attack.kind !== "kick" };
}

export function vehicleFrame(v: Vehicle, tick: number, half = 5): string {
  if (v.kind === "cow") return "cow";
  if (v.kind === "pedestrian") return `pedestrian-${v.id % 3}${Math.floor(tick / 12) % 2 && Math.abs(v.x) > half + 1.2 ? "-jump" : ""}`;
  return `${v.kind}-${v.speed < 0 ? "front" : "back"}`;
}

/** Draw a sprite standing at (x, y); scale is screen pixels per metre. */
export function drawSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, scale: number, flip = false): void {
  const f = ATLAS[name];
  if (!f || !sheet) return;
  const [sx, sy, w, h, ax, ay, ppm] = f;
  const k = scale / ppm;
  if (h * k < 2.5) return; // a speck in the haze
  if (flip) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(-1, 1);
    ctx.drawImage(sheet, sx, sy, w, h, -ax * k, -ay * k, w * k, h * k);
    ctx.restore();
  } else ctx.drawImage(sheet, sx, sy, w, h, x - ax * k, y - ay * k, w * k, h * k);
}
