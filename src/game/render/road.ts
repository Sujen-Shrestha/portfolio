import { sample } from "../sim/track";
import { halfOf, SEG, type MapDef, type ThemeId } from "../sim/types";
import { project, type Camera } from "./project";
import { section, waterLevel, type Point } from "./terrain";
import { THEMES, type Theme } from "./themes";

export const DRAW = 180;
const FOG_STEPS = 24;

type RGB = [number, number, number];
const rgb = (hex: string): RGB => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const blend = (a: RGB, b: RGB, t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t)) as RGB;
/** A theme's colours, each pre-blended into the haze by distance. */
function mixPalette(t: Theme) {
  const thick = t.clear < 0.5 ? 0.97 : 0.8;
  const fogged = (c: string | RGB) => Array.from({ length: FOG_STEPS }, (_, i) => `rgb(${blend(typeof c === "string" ? rgb(c) : c, t.haze, (i / (FOG_STEPS - 1)) ** 1.4 * thick)})`);
  const slope = ([a, b]: [string, string]) => Array.from({ length: 8 }, (_, i) => fogged(blend(rgb(a), rgb(b), i / 7)));
  return {
    verge: t.verge.map(fogged), tread: slope(t.tread), riser: slope(t.riser), crest: fogged(t.crest), bank: t.bank.map(fogged),
    low: t.low.map(fogged), glint: t.glint ? fogged(t.glint) : null, wall: t.wall ? { ...t.wall, colors: t.wall.colors.map(fogged) } : null,
    tar: t.tar.map(fogged), dirt: t.dirt.map(fogged), gravel: t.gravel.map(fogged), edge: fogged("#f3ecff"), dash: fogged("#ffc83d"), clear: t.clear,
  };
}
const palettes = new Map<ThemeId, ReturnType<typeof mixPalette>>();
const paletteOf = (id: ThemeId) => { let p = palettes.get(id); if (!p) palettes.set(id, (p = mixPalette(THEMES[id]))); return p; };

/** One projected cross-section of the world, kept so sprites can be placed on it. */
export type Slice = { i: number; z: number; y: number; sx: number; sy: number; scale: number; bend: number };

export function layRoad(map: MapDef, cam: Camera, w: number, h: number): Slice[] {
  const first = Math.max(0, Math.floor(cam.z / SEG));
  const out: Slice[] = [];
  let heading = 0, bend = 0;
  for (let n = 0; n < DRAW; n++) {
    const s = map.segments[first + n];
    if (!s) break;
    // The first slice starts just in front of the lens rather than behind it.
    const z = Math.max((first + n) * SEG, cam.z + 0.7), y = n === 0 ? sample(map, z).y : s.y;
    const p = project(cam, bend, y, z, w, h);
    out.push({ i: first + n, z, y, sx: p?.sx ?? 0, sy: p?.sy ?? h * 2, scale: p?.scale ?? 0, bend });
    const len = (first + n + 1) * SEG - z;
    heading += s.curve * Math.max(0, len);
    bend += heading * Math.max(0, len);
  }
  return out;
}

export function drawStrip(c: CanvasRenderingContext2D, map: MapDef, road: Slice[], n: number, time: number, w: number, h: number) {
  const near = road[n], far = road[n + 1], C = paletteOf(map.theme);
  const fog = Math.min(FOG_STEPS - 1, Math.floor((n / DRAW / C.clear) * FOG_STEPS));
  const band = Math.floor(near.i / 3) % 2;
  const face = (a: Point, b: Point, a2: Point, b2: Point, color: string, s2: Slice) => {
    const nx = near.sx, ns = near.scale, fx = s2.sx, fs = s2.scale;
    // Skip anything wholly off screen, with a margin for camera shake and tilt.
    const xs = [nx + a[0] * ns, nx + b[0] * ns, fx + a2[0] * fs, fx + b2[0] * fs];
    if (Math.max(...xs) < -w * 0.12 || Math.min(...xs) > w * 1.12) return;
    if (Math.min(near.sy + (near.y - Math.max(a[1], b[1])) * ns, s2.sy + (s2.y - Math.max(a2[1], b2[1])) * fs) > h * 1.12) return;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(nx + a[0] * ns, near.sy + (near.y - a[1]) * ns + 1); c.lineTo(nx + b[0] * ns, near.sy + (near.y - b[1]) * ns + 1);
    c.lineTo(fx + b2[0] * fs, s2.sy + (s2.y - b2[1]) * fs); c.lineTo(fx + a2[0] * fs, s2.sy + (s2.y - a2[1]) * fs);
    c.fill();
  };

  // Land and water. Distant slices are drawn in longer pieces.
  const stride = n > 110 ? 4 : n > 50 ? 2 : 1;
  if (n % stride === 0) {
    const end = road[Math.min(road.length - 1, n + stride)];
    const A = section(map, near.i), B = section(map, end.i), level = waterLevel(map);
    const shore = A.left.length - 1;
    face([A.left[shore][0], level], [-1400, level], [B.left[shore][0], level], [-1400, level], C.low[(near.i >> 1) & 1][fog], end);
    if (C.wall) { // the other side of the gorge
      const { x, h: up, colors } = C.wall, lean = (i: number) => Math.sin(i * 0.05) * 9 + Math.sin(i * 0.021) * 14, a = lean(near.i), b = lean(end.i), col = colors[(near.i >> 2) & 1][fog];
      face([-x - a, level], [-x - 26 - a, level + up * 0.6 + a], [-x - b, level], [-x - 26 - b, level + up * 0.6 + b], col, end);
      face([-x - 26 - a, level + up * 0.6 + a], [-400, level + up * 1.5], [-x - 26 - b, level + up * 0.6 + b], [-400, level + up * 1.5], colors[((near.i >> 2) + 1) & 1][fog], end);
    }
    if (n > 3 && C.glint) { // sunlight broken on the ripples
      const x = -30 - ((near.i * 53) % (C.wall ? 26 : 170)), len = 5 + (near.i % 5) * 4, on = Math.sin(time * 1.7 + near.i) * 0.5 + 0.5;
      c.globalAlpha = 0.2 + on * 0.5;
      const mid: Slice = { ...near, sx: near.sx + (end.sx - near.sx) * 0.12, sy: near.sy + (end.sy - near.sy) * 0.12, scale: near.scale + (end.scale - near.scale) * 0.12, y: near.y + (end.y - near.y) * 0.12 };
      face([x, level], [x - len, level], [x - 1, level], [x - len + 2, level], C.glint[fog], mid);
      c.globalAlpha = 1;
    }
    for (let k = shore; k > 0; k--) face(A.left[k], A.left[k - 1], B.left[k], B.left[k - 1], C.bank[k - 1][fog], end);
    const top = A.right.length - 1;
    face(A.right[top], A.right[top - 1], B.right[top], B.right[top - 1], C.crest[fog], end);
    for (let k = top - 1; k > 0; k--) {
      const t = (k - 1) >> 1;
      face(A.right[k], A.right[k - 1], B.right[k], B.right[k - 1], (k % 2 ? C.tread : C.riser)[t][fog], end);
    }
  }

  const flat = (xa: number, xb: number, color: string) => face([xa, near.y], [xb, near.y], [xa, far.y], [xb, far.y], color, far);
  const R = halfOf(map);
  // Only beside the tarmac: anything under it would show through as a hairline between strips.
  for (const s of [-1, 1]) { flat(s * (R + 1.7), s * (R + 1.1), C.verge[band][fog]); flat(s * (R + 1.2), s * (R - 0.1), C.dirt[band][fog]); }
  const loose = map.segments[near.i].surface === "gravel";
  flat(-R, R, (loose ? C.gravel : C.tar)[band][fog]);
  if (loose) { // worn wheel tracks, no paint
    if (n < 90) for (const x of [-R * 0.62, -R * 0.38, R * 0.38, R * 0.62]) flat(x - 0.28, x + 0.28, C.dirt[band ^ 1][fog]);
  } else if (n < 110) {
    flat(-R + 0.15, -R + 0.32, C.edge[fog]);
    flat(R - 0.32, R - 0.15, C.edge[fog]);
    if (R >= 6) { // highway: solid double centre line, broken white lane lines
      flat(-0.22, -0.08, C.dash[fog]);
      flat(0.08, 0.22, C.dash[fog]);
      if (near.i % 3 === 0) for (const x of [-R / 2, R / 2]) flat(x - 0.07, x + 0.07, C.edge[fog]);
    } else if (near.i % 4 < 2) flat(-0.09, 0.09, C.dash[fog]);
  }
}
