import { ROAD_HALF, SEG, type MapDef } from "../sim/types";
import { project, type Camera } from "./project";

export const DRAW = 180;
const FOG_STEPS = 24;
const HAZE: [number, number, number] = [226, 118, 116];

const mix = (hex: string, t: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number, i: number) => Math.round(v + (HAZE[i] - v) * t);
  return `rgb(${f(n >> 16, 0)},${f((n >> 8) & 255, 1)},${f(n & 255, 2)})`;
};
/** Every colour pre-blended into the evening haze by distance. */
const fogged = (hex: string) => Array.from({ length: FOG_STEPS }, (_, i) => mix(hex, (i / (FOG_STEPS - 1)) ** 1.5 * 0.86));
const C = {
  grass: ["#4c8a4e", "#447e4a"].map(fogged), lake: ["#3a62b4", "#3f6bbf"].map(fogged), bank: ["#c79a68", "#b98c5e"].map(fogged),
  tar: ["#50486c", "#443d5d"].map(fogged), dirt: ["#a87a58", "#9c7050"].map(fogged), edge: fogged("#f3ecff"), dash: fogged("#ffc83d"),
};

/** One projected cross-section of road, kept so sprites can be placed on it. */
export type Slice = { i: number; sx: number; sy: number; scale: number; bend: number; visible: boolean };

/** How far the road has drifted sideways at each segment ahead of the camera. */
export function layRoad(map: MapDef, cam: Camera, w: number, h: number): Slice[] {
  const first = Math.max(0, Math.floor(cam.z / SEG));
  const out: Slice[] = [];
  let heading = 0, bend = 0;
  const f0 = cam.z / SEG - first;
  for (let n = 0; n < DRAW; n++) {
    const s = map.segments[first + n];
    if (!s) break;
    const p = project(cam, bend, s.y, (first + n) * SEG, w, h);
    out.push({ i: first + n, sx: p?.sx ?? 0, sy: p?.sy ?? h * 2, scale: p?.scale ?? 0, bend, visible: !!p });
    heading += s.curve * SEG * (n === 0 ? 1 - f0 : 1);
    bend += heading * SEG;
  }
  return out;
}

export function drawStrip(c: CanvasRenderingContext2D, near: Slice, far: Slice, n: number, w: number, h: number) {
  const y1 = near.visible ? near.sy : h + 400, y2 = far.sy;
  if (!far.visible || y2 >= y1 || y2 > h) return;
  // The strip under the camera has no near edge; extend it from the far one.
  const nx = near.visible ? near.sx : far.sx, ns = near.visible ? near.scale : far.scale * ((y1 - h * 0.42) / Math.max(1, y2 - h * 0.42));
  const fog = Math.min(FOG_STEPS - 1, Math.floor((n / DRAW) * FOG_STEPS));
  const band = Math.floor(near.i / 3) % 2;
  const quad = (xa: number, xb: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(nx + xa * ns, y1 + 1.5); c.lineTo(nx + xb * ns, y1 + 1.5);
    c.lineTo(far.sx + xb * far.scale, y2); c.lineTo(far.sx + xa * far.scale, y2);
    c.fill();
  };
  c.fillStyle = C.grass[band][fog];
  c.fillRect(0, y2, w, y1 - y2 + 2);
  quad(-900, -19, C.lake[(near.i >> 1) & 1][fog]);
  quad(-20, -17.5, C.bank[band][fog]);
  quad(-ROAD_HALF - 1.5, ROAD_HALF + 1.5, C.dirt[band][fog]);
  quad(-ROAD_HALF, ROAD_HALF, C.tar[band][fog]);
  if (n < 110) {
    quad(-ROAD_HALF + 0.15, -ROAD_HALF + 0.32, C.edge[fog]);
    quad(ROAD_HALF - 0.32, ROAD_HALF - 0.15, C.edge[fog]);
    if (near.i % 4 < 2) quad(-0.09, 0.09, C.dash[fog]);
  }
}
