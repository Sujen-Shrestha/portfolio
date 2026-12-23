import frames from "../assets/atlas.json";
import { RIVALS } from "../data/rivals";
import { moveOf } from "../sim/combat";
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
  if (r.mode === "crashed" || r.mode === "wrecked" || r.mode === "busted") {
    if (r.mode === "crashed" && r.modeTicks > 90) return `${look}/run-${Math.floor(r.modeTicks / 7) % 2}`;
    return `${look}/tumble-${Math.min(3, Math.floor(r.modeTicks / 12))}`;
  }
  const m = moveOf(r);
  if (r.attack && m) {
    const kind = r.attack.kind === "weapon" ? r.weapon : r.attack.kind;
    if (r.attack.tick < m.windup) return `${look}/${kind}-0`;
    if (r.attack.tick < m.windup + m.active + m.recovery * 0.4) return `${look}/${kind}-1`;
  }
  if (tick - r.lastHitTick < 14) return `${look}/stagger`;
  return `${look}/lean${Math.round(Math.max(-1, Math.min(1, r.lean)) * 2)}`;
}

/** Attack art faces right. */
export const riderFlip = (r: Rider) => r.attack?.side === -1;

export function vehicleFrame(v: Vehicle, tick: number): string {
  if (v.kind === "cow") return "cow";
  if (v.kind === "pedestrian") return `pedestrian-${v.id % 3}${Math.floor(tick / 12) % 2 && Math.abs(v.x) > 6.2 ? "-jump" : ""}`;
  return `${v.kind}-${v.speed < 0 ? "front" : "back"}`;
}

/** Draw a sprite standing at (x, y); scale is screen pixels per metre. */
export function drawSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, scale: number, flip = false): void {
  const f = ATLAS[name];
  if (!f || !sheet) return;
  const [sx, sy, w, h, ax, ay, ppm] = f;
  const k = scale / ppm;
  if (flip) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(-1, 1);
    ctx.drawImage(sheet, sx, sy, w, h, -ax * k, -ay * k, w * k, h * k);
    ctx.restore();
  } else ctx.drawImage(sheet, sx, sy, w, h, x - ax * k, y - ay * k, w * k, h * k);
}
